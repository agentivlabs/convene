import { fromYaml } from "@t3tools/shared/schemaYaml";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

const decodeWorkspace = Schema.decodeEffect(
  fromYaml(Schema.Struct({ packages: Schema.Array(Schema.String) })),
);
const dependencies = Schema.optional(Schema.Record(Schema.String, Schema.String));
const decodeManifest = Schema.decodeEffect(
  Schema.fromJsonString(
    Schema.Struct({
      name: Schema.String,
      dependencies,
      devDependencies: dependencies,
      optionalDependencies: dependencies,
      peerDependencies: dependencies,
      scripts: Schema.optional(
        Schema.Struct({
          test: Schema.optional(Schema.String),
          build: Schema.optional(Schema.String),
        }),
      ),
    }),
  ),
);

export const readWorkspace = Effect.fn("checkChanged.readWorkspace")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const workspace = yield* decodeWorkspace(
    yield* fs.readFileString(path.join(root, "pnpm-workspace.yaml")),
  );
  const manifests = yield* fs.glob(
    workspace.packages.map((dir) => `${dir}/package.json`),
    { root },
  );
  return yield* Effect.forEach(manifests, (file) =>
    Effect.gen(function* () {
      const pkg = yield* decodeManifest(yield* fs.readFileString(path.join(root, file)));
      return {
        dir: path.dirname(file),
        name: pkg.name,
        // These apps declare tasks in vite.config.ts outside their package manifests.
        hasTests: Boolean(pkg.scripts?.test) || pkg.name === "@t3tools/mobile-nitro",
        hasBuild:
          Boolean(pkg.scripts?.build) || pkg.name === "t3" || pkg.name === "@t3tools/marketing",
        dependencies: Object.keys({
          ...pkg.dependencies,
          ...pkg.devDependencies,
          ...pkg.optionalDependencies,
          ...pkg.peerDependencies,
        }),
      };
    }),
  );
});

const installInputs = new Set([
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".pnpmfile.cjs",
]);

const workspaceInputs = new Set([
  ...installInputs,
  ".npmrc",
  "tsconfig.json",
  "tsconfig.base.json",
  "tsconfig.effect.json",
  "vite.config.ts",
  "scripts/lib/cached-tests.ts",
  "scripts/lib/cli-test-files.ts",
]);

// Relative imports in app configs and the CLI bypass the workspace manifests.
const consumers = new Map<string, string[]>([
  ["scripts/lib/brand-assets.ts", ["t3", "@t3tools/mobile"]],
  ["scripts/lib/cli-assets.ts", ["t3"]],
  ["scripts/lib/cli-executable-imports.ts", ["t3"]],
  ["scripts/lib/cli-external-packages.ts", ["t3"]],
  ["scripts/lib/compile-cache.ts", ["t3"]],
  ["scripts/lib/public-config.ts", ["t3", "@t3tools/web", "@t3tools/mobile"]],
  ["scripts/lib/tagged-source-version.ts", ["t3", "@t3tools/web"]],
  ["scripts/lib/third-party-licenses.ts", ["@t3tools/web", "@t3tools/mobile"]],
]);

const nitroInput = (file: string) =>
  file.startsWith("apps/mobile/assets/") ||
  file.startsWith("apps/mobile/src/i18n/translations/") ||
  file === "apps/mobile/gt.config.json" ||
  file === "apps/mobile/src/features/browser/preview-stream.browser.ts" ||
  file === "apps/mobile/src/features/devices/device-stream.browser.ts";

export function decide(
  files: ReadonlyArray<string>,
  packages: Effect.Success<ReturnType<typeof readWorkspace>>,
) {
  const all = files.some(
    (file) =>
      workspaceInputs.has(file) ||
      file.startsWith("patches/") ||
      (file.startsWith("oxlint-plugin-t3code/") &&
        !file.startsWith("oxlint-plugin-t3code/test/") &&
        !file.endsWith(".test.ts")),
  );
  const affected = new Set<string>();
  const relatedTests = new Set<string>();
  for (const file of files) {
    if (file.startsWith("apps/web/public/.well-known/") && file.endsWith(".json")) {
      relatedTests.add("apps/mobile/app.config.test.ts");
    }
    if (file === "LICENSE" || file === "third-party-licenses.config.json") {
      relatedTests.add("scripts/lib/third-party-licenses.test.ts");
      affected.add("@t3tools/web");
      affected.add("@t3tools/mobile");
    }
    if (file === "packages/client-runtime/src/work-log/itemDetail.ts") {
      relatedTests.add("packages/provider-pi/src/server/adapter.test.ts");
    }
    if (file === "native/libghostty-vt/VERSION") {
      relatedTests.add("apps/web/src/terminal/ghostty/runtimeAbi.test.ts");
    }
    if (file === "native/libghostty-vt/include/ghostty/vt/key/event.h") {
      relatedTests.add("apps/web/src/terminal/ghostty/keyCodes.test.ts");
    }
    if (/^assets\/(dev|nightly|prod)\/[^/]+-web-[^/]+\.(png|ico)$/.test(file)) {
      affected.add(file.startsWith("assets/dev/") ? "t3" : "@t3tools/web");
      if (file.endsWith("-web-apple-touch-180.png")) affected.add("@t3tools/mobile");
    }
  }

  if (all) {
    for (const pkg of packages) affected.add(pkg.name);
  } else {
    // Nested Nitro modules own their files independently of the enclosing app.
    const deepestFirst = packages.toSorted((a, b) => b.dir.length - a.dir.length);
    for (const file of [...files, ...relatedTests]) {
      const owner = deepestFirst.find((pkg) => file.startsWith(`${pkg.dir}/`));
      if (owner) affected.add(owner.name);
      for (const name of consumers.get(file) ?? []) affected.add(name);
      if (nitroInput(file)) affected.add("@t3tools/mobile-nitro");
    }
    // Set iteration visits newly added dependents once, even in a cycle.
    for (const name of affected) {
      // Evals import server sources directly.
      if (name === "t3") affected.add("@t3tools/evals");
      for (const pkg of packages) {
        if (pkg.dependencies.includes(name)) affected.add(pkg.name);
      }
    }
  }

  const selected = packages.filter((pkg) => affected.has(pkg.name));
  const runPatchCheck = files.some(
    (file) =>
      installInputs.has(file) ||
      file.startsWith("patches/") ||
      file.startsWith("apps/mobile/deps/") ||
      file.startsWith("apps/web/deps/") ||
      file.endsWith("/package.json"),
  );
  return {
    affected: selected.map((pkg) => pkg.name),
    relatedTests,
    runPatchCheck,
    outputs: {
      test: selected.some((pkg) => pkg.hasTests),
      test_web: affected.has("@t3tools/web"),
      test_server: affected.has("t3"),
      build:
        files.some((file) => file.startsWith("docs/user/")) ||
        selected.some((pkg) => pkg.hasBuild && pkg.dir.startsWith("apps/")),
      rust: files.some(
        (file) => file.startsWith("native/resource-monitor/") || file.startsWith(".cargo/"),
      ),
      mobile_native: files.some(
        (file) =>
          /^apps\/mobile\/.*\.(swift|kts?)$/.test(file) ||
          file === "apps/mobile/.swiftlint.yml" ||
          file === "apps/mobile/detekt.yml" ||
          file === "scripts/mobile-native-static-check.ts",
      ),
    },
  };
}
