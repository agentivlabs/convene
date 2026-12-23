import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

const BuildPlatform = Schema.Literals(["mac", "linux", "win"]);
const BuildArch = Schema.Literals(["arm64", "x64", "universal"]);

const StageWorkspaceConfig = Schema.Struct({
  enableGlobalVirtualStore: Schema.optional(Schema.Boolean),
  supportedArchitectures: Schema.Struct({
    os: Schema.Array(Schema.String),
    cpu: Schema.Array(Schema.String),
    libc: Schema.optional(Schema.Array(Schema.String)),
  }),
  // pnpm 11 reads build approvals only from pnpm-workspace.yaml; omission fails staged lifecycle installs.
  allowBuilds: Schema.optional(Schema.Record(Schema.String, Schema.Boolean)),
  patchedDependencies: Schema.optional(Schema.Record(Schema.String, Schema.String)),
  overrides: Schema.optional(Schema.Record(Schema.String, Schema.String)),
  nodeLinker: Schema.optional(Schema.Literals(["hoisted"])),
});
type StageWorkspaceConfig = typeof StageWorkspaceConfig.Type;

export const STAGE_INSTALL_ARGS = ["install", "--prod"] as const;

export class StagePackageMutationOutsideStageError extends Schema.TaggedError<StagePackageMutationOutsideStageError>()(
  "StagePackageMutationOutsideStageError",
  {
    stageDir: Schema.String,
    targetPath: Schema.String,
    resolvedPath: Schema.String,
    operation: Schema.String,
  },
) {
  override get message(): string {
    return `Refusing to ${this.operation} outside stage directory (${this.stageDir}): ${this.targetPath} resolves to ${this.resolvedPath}`;
  }
}

export function resolveFffNativeDependencies(
  platform: typeof BuildPlatform.Type,
  arch: typeof BuildArch.Type,
  version: string,
): Record<string, string> {
  const architectures = arch === "universal" ? (["arm64", "x64"] as const) : [arch];

  if (platform === "mac") {
    return Object.fromEntries(
      architectures.map((architecture) => [`@ff-labs/fff-bin-darwin-${architecture}`, version]),
    );
  }

  if (platform === "win") {
    return Object.fromEntries(
      architectures.map((architecture) => [`@ff-labs/fff-bin-win32-${architecture}`, version]),
    );
  }

  // Linux builds link glibc, so a musl host cannot start them and never loads fff's musl binary.
  return Object.fromEntries(
    architectures.map((architecture) => [`@ff-labs/fff-bin-linux-${architecture}-gnu`, version]),
  );
}

export const assertStagedPathWithinStageDir = Effect.fn("assertStagedPathWithinStageDir")(
  function* (stageDir: string, targetPath: string, operation: string) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const resolvedStageDir = yield* fs.realPath(stageDir);
    const resolvedPath = yield* fs.realPath(targetPath);
    const relativePath = path.relative(resolvedStageDir, resolvedPath);
    if (
      relativePath === "" ||
      relativePath === ".." ||
      relativePath.startsWith(`..${path.sep}`) ||
      path.isAbsolute(relativePath)
    ) {
      return yield* new StagePackageMutationOutsideStageError({
        stageDir: resolvedStageDir,
        targetPath,
        resolvedPath,
        operation,
      });
    }
    return resolvedPath;
  },
);

// ONNX ships every native binding in one package. Prune foreign platform/arch binaries when staging.
export const pruneOnnxBindings = Effect.fn("pruneOnnxBindings")(function* (
  stageDir: string,
  platform: typeof BuildPlatform.Type,
  arch: typeof BuildArch.Type,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const bin = yield* assertStagedPathWithinStageDir(
    stageDir,
    path.join(stageDir, "node_modules/onnxruntime-node/bin/napi-v6"),
    "prune onnxruntime-node bindings",
  );
  const { os, cpu } = createStageWorkspaceConfig({ platform, arch }).supportedArchitectures;
  for (const system of yield* fs.readDirectory(bin)) {
    const dir = path.join(bin, system);
    if (!os.includes(system)) {
      yield* fs.remove(dir, { recursive: true });
      continue;
    }
    for (const machine of yield* fs.readDirectory(dir)) {
      const machineDir = path.join(dir, machine);
      if (!cpu.includes(machine)) {
        yield* fs.remove(machineDir, { recursive: true });
      } else if (system === "darwin") {
        const staged = yield* assertStagedPathWithinStageDir(
          stageDir,
          machineDir,
          "prune ONNX dylib",
        );
        const library = path.join(staged, "libonnxruntime.1.dylib");
        if ((yield* fs.exists(library)) && (yield* fs.realPath(library)) === library) {
          for (const file of yield* fs.readDirectory(staged)) {
            if (/^libonnxruntime\.1\.\d+\.\d+\.dylib$/.test(file)) {
              yield* fs.remove(path.join(staged, file));
            }
          }
        }
      }
    }
  }
});

export function createStageWorkspaceConfig(input: {
  readonly platform: typeof BuildPlatform.Type;
  readonly arch: typeof BuildArch.Type;
  readonly allowBuilds?: Record<string, boolean>;
  readonly patchedDependencies?: Record<string, string>;
  readonly overrides?: Record<string, string>;
}): StageWorkspaceConfig {
  const { platform, arch, allowBuilds, patchedDependencies, overrides } = input;
  const hostOs = platform === "mac" ? "darwin" : platform === "win" ? "win32" : "linux";
  const hostCpu = arch === "universal" ? ["arm64", "x64"] : [arch];
  const supportedArchitectures =
    platform === "linux"
      ? {
          os: [hostOs],
          cpu: hostCpu,
          libc: ["glibc"],
        }
      : {
          os: [hostOs],
          cpu: hostCpu,
        };

  return {
    // Staging mutates installed packages in place; never link into a shared global virtual store.
    enableGlobalVirtualStore: false,
    supportedArchitectures,
    ...(allowBuilds && Object.keys(allowBuilds).length > 0 ? { allowBuilds } : {}),
    ...(patchedDependencies && Object.keys(patchedDependencies).length > 0
      ? { patchedDependencies }
      : {}),
    ...(overrides && Object.keys(overrides).length > 0 ? { overrides } : {}),
  };
}

export function createStagePatchedDependencies(
  patchedDependencies: Record<string, string>,
  dependencies: Record<string, unknown>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(patchedDependencies).filter(([patchKey]) =>
      Object.hasOwn(dependencies, getPatchedDependencyPackageName(patchKey)),
    ),
  );
}

function getPatchedDependencyPackageName(patchKey: string): string {
  const versionSeparator = patchKey.lastIndexOf("@");
  return versionSeparator > 0 ? patchKey.slice(0, versionSeparator) : patchKey;
}
