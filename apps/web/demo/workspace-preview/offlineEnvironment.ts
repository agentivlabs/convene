import {
  AuthFilesystemReadScope,
  AuthOrchestrationReadScope,
  ExecutionEnvironmentDescriptor,
  ORCHESTRATION_PROTOCOL_VERSION,
  ORCHESTRATION_V2_WS_METHODS,
  ProviderInstanceId,
  ServerConfig,
  ThreadId,
  WS_METHODS,
  WsRpcGroup,
  type OrchestrationV2ShellStreamItem,
  type OrchestrationV2ThreadStreamItem,
  type TerminalMetadataStreamEvent,
  type VcsStatusStreamEvent,
} from "@t3tools/contracts";
import type {
  ConnectionCatalogEntry,
  EnvironmentConnectionLease,
  RouteCheck,
} from "@t3tools/client-runtime/connection";
import type { WsRpcProtocolClient } from "@t3tools/client-runtime/rpc";
import { DEFAULT_RESOLVED_KEYBINDINGS } from "@t3tools/shared/keybindings";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { RpcSchema } from "effect/rpc";

import { isCipDemo, projects, runs, runReview, sampleThreads } from "./cip-010/fixtures";
import type { Period, Scope } from "./cip-010/review";
import { APP_VERSION } from "../../src/branding";
import {
  OFFLINE_ANTIGRAVITY_INSTANCE,
  OFFLINE_CODEX_INSTANCE,
  OFFLINE_CURSOR_INSTANCE,
  OFFLINE_ENVIRONMENT_ID,
  OFFLINE_OPENCODE_INSTANCE,
  OFFLINE_PI_INSTANCE,
  createOfflineWorkspaceDataset,
} from "./offlineDataset";

export const OFFLINE_HTTP_ORIGIN = "http://offline.convene.local";
export const OFFLINE_HTTP_BASE_URL = `${OFFLINE_HTTP_ORIGIN}/`;
export const OFFLINE_WS_BASE_URL = "ws://offline.convene.local/";
const OFFLINE_ANTHROPIC_INSTANCE = ProviderInstanceId.make("anthropic");

const OFFLINE_DESCRIPTOR = {
  environmentId: OFFLINE_ENVIRONMENT_ID,
  label: "Offline preview",
  platform: { os: "darwin", arch: "arm64" },
  serverVersion: APP_VERSION,
  orchestrationProtocolVersion: ORCHESTRATION_PROTOCOL_VERSION,
  capabilities: {
    repositoryIdentity: true,
    sideChats: false,
    freshContext: false,
    worktreeLaunchWithoutBaseRef: false,
    threadStop: false,
    issues: false,
    pullRequests: false,
  },
} as const;

const OFFLINE_AUTH = {
  policy: "loopback-browser",
  bootstrapMethods: ["one-time-token"],
  sessionMethods: ["browser-session-cookie"],
  sessionCookieName: "t3_session",
} as const;

const CODEX_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "reasoningEffort",
      label: "Reasoning effort",
      type: "select",
      role: "reasoning",
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
        { id: "xhigh", label: "Extra High" },
      ],
    },
  ],
} as const;

const GEMINI_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "thought_level",
      label: "Thinking level",
      type: "select",
      role: "reasoning",
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
        { id: "xhigh", label: "XHigh" },
      ],
    },
  ],
} as const;

const ANTIGRAVITY_CLAUDE_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "thought_level",
      label: "Thinking level",
      type: "select",
      role: "reasoning",
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
      ],
    },
  ],
} as const;

const ANTHROPIC_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "effort",
      label: "Effort",
      type: "select",
      role: "reasoning",
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
      ],
    },
  ],
} as const;

const OFFLINE_PROVIDERS = [
  {
    instanceId: OFFLINE_CODEX_INSTANCE,
    driver: "codex",
    displayName: "Codex",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [
      {
        slug: "gpt-5.4",
        name: "GPT-5.4",
        isCustom: false,
        capabilities: CODEX_REASONING_CAPABILITIES,
      },
      {
        slug: "gpt-5.5",
        name: "GPT-5.5",
        isCustom: false,
        capabilities: CODEX_REASONING_CAPABILITIES,
      },
    ],
  },
  {
    instanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
    driver: "antigravity",
    displayName: "Antigravity",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [
      {
        slug: "gemini-4-neon",
        name: "Gemini 4 Neon",
        isCustom: false,
        capabilities: GEMINI_REASONING_CAPABILITIES,
      },
      {
        slug: "claude-opus",
        name: "Claude Opus",
        isCustom: false,
        capabilities: ANTIGRAVITY_CLAUDE_REASONING_CAPABILITIES,
      },
    ],
  },
  {
    instanceId: OFFLINE_PI_INSTANCE,
    driver: "pi",
    displayName: "Pi",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [{ slug: "gemma-4-31b", name: "Gemma 4 31B", isCustom: false, capabilities: null }],
  },
  {
    instanceId: OFFLINE_CURSOR_INSTANCE,
    driver: "cursor",
    displayName: "Cursor",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [
      { slug: "composer", name: "Composer", isCustom: false, capabilities: null },
      { slug: "gpt-5.4", name: "GPT-5.4", isCustom: false, capabilities: null },
    ],
  },
  {
    instanceId: OFFLINE_OPENCODE_INSTANCE,
    driver: "opencode",
    displayName: "OpenCode",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [
      { slug: "opencode-default", name: "OpenCode Default", isCustom: false, capabilities: null },
      { slug: "gemma-4-31b", name: "Gemma 4 31B", isCustom: false, capabilities: null },
    ],
  },
  {
    instanceId: OFFLINE_ANTHROPIC_INSTANCE,
    driver: "claudeAgent",
    displayName: "Anthropic",
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: "ready",
    auth: { status: "authenticated" },
    checkedAt: "2026-05-12T13:30:00.000Z",
    models: [
      {
        slug: "claude-opus-4-6",
        name: "Claude Opus",
        shortName: "Claude Opus",
        subProvider: "Anthropic",
        isCustom: false,
        capabilities: ANTHROPIC_REASONING_CAPABILITIES,
      },
      {
        slug: "claude-sonnet-4-6",
        name: "Claude Sonnet",
        shortName: "Claude Sonnet",
        subProvider: "Anthropic",
        isCustom: false,
        capabilities: ANTHROPIC_REASONING_CAPABILITIES,
      },
    ],
  },
] as const;

const OFFLINE_PROVIDER_INSTANCES = Object.fromEntries(
  OFFLINE_PROVIDERS.map((provider) => [
    provider.instanceId,
    {
      driver: provider.driver,
      displayName: provider.displayName,
      enabled: true,
    },
  ]),
);

const decodeServerConfig = Schema.decodeUnknownSync(ServerConfig);

export const OFFLINE_ENCODED_DESCRIPTOR = Schema.encodeSync(ExecutionEnvironmentDescriptor)(
  Schema.decodeSync(ExecutionEnvironmentDescriptor)(OFFLINE_DESCRIPTOR),
);

export const OFFLINE_AUTH_SESSION = {
  authenticated: true,
  auth: OFFLINE_AUTH,
  // Read-only grants keep the composer input editable while disabling live sending cleanly.
  scopes: [AuthOrchestrationReadScope],
  permissions: [AuthOrchestrationReadScope, AuthFilesystemReadScope],
  sessionMethod: "browser-session-cookie",
  expiresAt: "2099-01-01T00:00:00.000Z",
} as const;

let dataset = isCipDemo
  ? createOfflineWorkspaceDataset(projects, sampleThreads, 0)
  : createOfflineWorkspaceDataset();
let sequence = 1;
const listeners = new Set<() => void>();

export function startReview(period: Period, scope: Scope) {
  const attempt =
    1 + runs.filter(({ result }) => result.period === period && result.scope === scope).length;
  const run = runReview(period, scope, runs.length + 1, new Date().toISOString(), attempt);
  const next = createOfflineWorkspaceDataset([], [run.spec], 0);
  runs.unshift(run);
  dataset = {
    ...dataset,
    threadShells: [...next.threadShells, ...dataset.threadShells],
    projectionsByThreadId: new Map([
      ...dataset.projectionsByThreadId,
      ...next.projectionsByThreadId,
    ]),
  };
  sequence++;
  for (const publish of listeners) publish();
  return ThreadId.make(run.spec.id);
}

const OFFLINE_SERVER_CONFIG: ServerConfig = {
  ...decodeServerConfig({
    environment: OFFLINE_DESCRIPTOR,
    auth: OFFLINE_AUTH,
    cwd: "/Users/alex/Workspace/quarterly-ops",
    keybindingsConfigPath: "/Users/alex/.convene/keybindings.json",
    keybindings: [],
    issues: [],
    providers: OFFLINE_PROVIDERS,
    availableEditors: [],
    observability: {
      logsDirectoryPath: "/Users/alex/.convene/logs",
      localTracingEnabled: false,
      otlpTracesEnabled: false,
      otlpMetricsEnabled: false,
    },
    settings: {
      providerInstances: OFFLINE_PROVIDER_INSTANCES,
    },
    threadSnapshotPagination: true,
    threadResumeCompletionMarker: true,
    shellResumeCompletionMarker: true,
    shellThreadFamilies: true,
  }),
  keybindings: DEFAULT_RESOLVED_KEYBINDINGS,
};

function makeStaticStream<A>(items: ReadonlyArray<A>) {
  return Stream.unwrap(
    Effect.gen(function* () {
      const queue = yield* Queue.unbounded<A>();
      yield* Queue.offerAll(queue, items);
      return Stream.fromQueue(queue);
    }),
  );
}

const configSnapshot = {
  version: 1 as const,
  type: "snapshot" as const,
  config: OFFLINE_SERVER_CONFIG,
};

const shellSnapshot = (): OrchestrationV2ShellStreamItem => ({
  kind: "snapshot",
  snapshot: {
    schemaVersion: 1,
    snapshotSequence: sequence,
    projects: dataset.projects,
    threads: dataset.threadShells,
    archivedThreads: [],
  },
});

const subscribeServerConfig = () => makeStaticStream([configSnapshot]);

const rpcHandlers: Readonly<Record<string, (input: never) => unknown>> = {
  [ORCHESTRATION_V2_WS_METHODS.subscribeShell]: () =>
    Stream.callback<OrchestrationV2ShellStreamItem>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const publish = () => Queue.offerUnsafe(queue, shellSnapshot());
          publish();
          Queue.offerUnsafe(queue, { kind: "synchronized" });
          listeners.add(publish);
          return publish;
        }),
        (publish) => Effect.sync(() => listeners.delete(publish)),
      ).pipe(Effect.andThen(Effect.never)),
    ),
  [ORCHESTRATION_V2_WS_METHODS.subscribeThread]: (input: { readonly threadId: ThreadId }) => {
    const projection = dataset.projectionsByThreadId.get(input.threadId);
    if (projection === undefined) return Stream.never;
    return makeStaticStream<OrchestrationV2ThreadStreamItem>([
      { kind: "snapshot", snapshotSequence: sequence, projection },
      { kind: "synchronized" },
    ]);
  },
  [ORCHESTRATION_V2_WS_METHODS.getThreadFamily]: (input: { readonly threadId: ThreadId }) => {
    const found = dataset.threadShells.find((thread) => thread.id === input.threadId);
    if (found === undefined) {
      return Effect.succeed({ snapshotSequence: sequence, threads: [] });
    }
    const rootThreadId = found.lineage.rootThreadId;
    return Effect.succeed({
      snapshotSequence: sequence,
      threads: dataset.threadShells.filter(
        (thread) => thread.lineage.rootThreadId === rootThreadId,
      ),
    });
  },
  [WS_METHODS.subscribeTerminalMetadata]: () =>
    makeStaticStream<TerminalMetadataStreamEvent>([{ type: "snapshot", terminals: [] }]),
  [WS_METHODS.subscribeVcsStatus]: () => makeStaticStream<VcsStatusStreamEvent>([]),
  [WS_METHODS.subscribeServerConfig]: subscribeServerConfig,
};

const offlineRpcClient = new Proxy(rpcHandlers, {
  get: (target, method: string) =>
    target[method] ??
    (() => {
      const rpc = WsRpcGroup.requests.get(method);
      return rpc && RpcSchema.isStreamSchema(rpc.successSchema) ? Stream.never : Effect.never;
    }),
});

const offlineSession: EnvironmentConnectionLease["session"] = {
  client: offlineRpcClient as unknown as WsRpcProtocolClient,
  initialConfig: Effect.succeed(OFFLINE_SERVER_CONFIG),
  subscribeServerConfig,
  ready: Effect.void,
  probe: Effect.void,
  inboundFrames: Effect.succeed(0),
  awaitingReply: Effect.succeed(false),
  closed: Effect.never,
};

export const offlineConnectionDriver = {
  connect: (entry: ConnectionCatalogEntry) =>
    Effect.succeed<EnvironmentConnectionLease>({
      prepared: {
        environmentId: OFFLINE_ENVIRONMENT_ID,
        label: OFFLINE_DESCRIPTOR.label,
        httpBaseUrl: OFFLINE_HTTP_BASE_URL,
        socketUrl: OFFLINE_WS_BASE_URL,
        httpAuthorization: null,
        target: entry.target,
      },
      session: offlineSession,
      refusedRouteIds: [],
    }),
  preflight: () => Effect.succeed("ready" as const),
  checkHost: () => Effect.succeed<RouteCheck>("answered"),
};
