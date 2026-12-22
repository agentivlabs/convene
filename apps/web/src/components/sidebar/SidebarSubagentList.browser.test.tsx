import { RegistryContext } from "@effect/atom-react";
import {
  AVAILABLE_CONNECTION_STATE,
  BearerConnectionTarget,
  PrimaryConnectionTarget,
  type SupervisorConnectionState,
} from "@t3tools/client-runtime/connection";
import { scopeThreadRef, scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { EnvironmentCatalogState } from "@t3tools/client-runtime/state/connections";
import {
  EMPTY_SHELL_STATE,
  presentThreadShell,
  type EnvironmentShellState,
} from "@t3tools/client-runtime/state/shell";
import {
  DEFAULT_CLIENT_SETTINGS,
  EnvironmentId,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  RuntimeRequestId,
  ThreadId,
  type OrchestrationV2ShellSnapshot,
  type OrchestrationV2ThreadShell,
  type ScopedThreadRef,
} from "@t3tools/contracts";
import * as Cause from "effect/Cause";
import * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";
import type { MouseEvent as ReactMouseEvent } from "react";
import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";
import { environmentCatalog } from "../../connection/catalog";
import { connectionAtomRuntime } from "../../connection/runtime";
import { __setClientSettingsForTests, getClientSettings } from "../../hooks/useSettings";
import { useRightPanelStore } from "../../rightPanelStore";
import { environmentShell } from "../../state/shell";
import { environmentThreadShells, threadFamilies } from "../../state/threads";
import { SharedTooltipProvider } from "../ui/shared-tooltip";
import { SidebarSubagentList } from "./SidebarSubagentList";
import { SidebarThreadGroup } from "./SidebarThreadGroup";
import { SidebarThreadRow, type SidebarProviderEntry } from "./SidebarThreadRow";
import { DEFAULT_SIDEBAR_ROW_LAYOUT } from "./sidebarRowLayout";

const LOCAL_ENV = EnvironmentId.make("env-local");
const REMOTE_ENV = EnvironmentId.make("env-remote");
const PROJECT_ID = ProjectId.make("project-convene");

const CODEX_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "reasoningEffort",
      label: "Reasoning effort",
      type: "select" as const,
      role: "reasoning" as const,
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
        { id: "xhigh", label: "Extra High" },
      ],
    },
  ],
};

const ANTIGRAVITY_REASONING_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "thought_level",
      label: "Thinking level",
      type: "select" as const,
      role: "reasoning" as const,
      currentValue: "medium",
      options: [
        { id: "low", label: "Low" },
        { id: "medium", label: "Medium", isDefault: true },
        { id: "high", label: "High" },
        { id: "xhigh", label: "XHigh" },
      ],
    },
  ],
};

const PROVIDERS: ReadonlyMap<string, SidebarProviderEntry> = new Map([
  [
    "codex",
    {
      instanceId: ProviderInstanceId.make("codex"),
      driverKind: ProviderDriverKind.make("codex"),
      enabled: true,
      displayName: "Codex",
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
  ],
  [
    "antigravity",
    {
      instanceId: ProviderInstanceId.make("antigravity"),
      driverKind: ProviderDriverKind.make("antigravity"),
      enabled: true,
      displayName: "Antigravity",
      models: [
        {
          slug: "gemini-4-neon",
          name: "Gemini 4 Neon",
          isCustom: false,
          capabilities: ANTIGRAVITY_REASONING_CAPABILITIES,
        },
        {
          slug: "claude-opus",
          name: "Claude Opus",
          isCustom: false,
          capabilities: ANTIGRAVITY_REASONING_CAPABILITIES,
        },
      ],
    },
  ],
  [
    "pi",
    {
      instanceId: ProviderInstanceId.make("pi"),
      driverKind: ProviderDriverKind.make("pi"),
      enabled: true,
      displayName: "Pi",
      models: [{ slug: "gemma-4-31b", name: "Gemma 4 31B", isCustom: false, capabilities: null }],
    },
  ],
]);

function makeShell(
  overrides: Partial<OrchestrationV2ThreadShell> & {
    readonly id: ThreadId;
    readonly title: string;
  },
): OrchestrationV2ThreadShell {
  const createdAt = overrides.createdAt ?? DateTime.makeUnsafe("2026-05-12T13:00:00.000Z");
  const updatedAt = overrides.updatedAt ?? createdAt;
  const providerInstanceId =
    overrides.providerInstanceId ??
    overrides.modelSelection?.instanceId ??
    ProviderInstanceId.make("codex");
  return {
    projectId: PROJECT_ID,
    providerInstanceId,
    modelSelection: {
      instanceId: providerInstanceId,
      model: "gpt-5.4",
    },
    runtimeMode: "full-access",
    interactionMode: "default",
    branch: null,
    worktreePath: null,
    lineage: {
      rootThreadId: overrides.id,
      parentThreadId: null,
      relationshipToParent: null,
    },
    forkedFrom: null,
    activeProviderThreadId: null,
    createdBy: "user",
    creationSource: "web",
    latestRunId: RunId.make(`run-${overrides.id}`),
    latestExecutedModel: null,
    activeRunId: null,
    status: "completed",
    pendingRuntimeRequest: null,
    latestVisibleMessage: null,
    latestUserMessageAt: null,
    hasActionableProposedPlan: false,
    itemCount: 1,
    visibleItemCount: 1,
    createdAt,
    updatedAt,
    archivedAt: null,
    settledOverride: null,
    settledAt: null,
    lastVisitedAt: updatedAt,
    deletedAt: null,
    ...overrides,
  };
}

function makeCatalog(environments: ReadonlyArray<EnvironmentId>): EnvironmentCatalogState {
  return {
    isReady: true,
    entries: new Map(
      environments.map((environmentId) => [
        environmentId,
        {
          target:
            environmentId === LOCAL_ENV
              ? new PrimaryConnectionTarget({
                  environmentId,
                  label: "Local",
                  httpBaseUrl: "http://127.0.0.1:4100",
                  wsBaseUrl: "ws://127.0.0.1:4100",
                })
              : new BearerConnectionTarget({
                  environmentId,
                  connectionId: environmentId,
                  label: "Remote",
                }),
          profile: Option.none(),
          enabled: true,
        },
      ]),
    ),
  };
}

function makeSnapshot(
  threads: ReadonlyArray<OrchestrationV2ThreadShell>,
): OrchestrationV2ShellSnapshot {
  return {
    schemaVersion: 1,
    snapshotSequence: 1,
    projects: [],
    threads,
    archivedThreads: [],
  };
}

const CONNECTED_CONNECTION_STATE: SupervisorConnectionState = {
  ...AVAILABLE_CONNECTION_STATE,
  desired: true,
  network: "online",
  phase: "connected",
  generation: 1,
};

const OFFLINE_TEST_RUNTIME = AsyncResult.failure<never>(
  Cause.die(new Error("Offline test registry has no live environment connection.")),
);

function makeShellState(threads: ReadonlyArray<OrchestrationV2ThreadShell>): EnvironmentShellState {
  return {
    ...EMPTY_SHELL_STATE,
    status: "live",
    generation: 1,
    snapshot: Option.some(makeSnapshot(threads)),
    error: Option.none(),
  };
}

function createSeededRegistry(
  threadsByEnvironment: ReadonlyMap<EnvironmentId, ReadonlyArray<OrchestrationV2ThreadShell>>,
  leadRefs: ReadonlyArray<ScopedThreadRef>,
) {
  const environments = [...threadsByEnvironment.keys()];
  const catalog = makeCatalog(environments);
  const atoms: Array<Atom.Atom<unknown>> = [];
  const seed = <A,>(atom: Atom.Atom<A>, value: A, options?: Atom.InitialValueOptions) => {
    atoms.push(atom);
    return options === undefined
      ? Atom.initialValue(atom, value)
      : Atom.initialValue(atom, value, options);
  };
  const initialValues = [
    seed(connectionAtomRuntime, OFFLINE_TEST_RUNTIME, { skipInitialRun: true }),
    seed(environmentCatalog.catalogAtom, AsyncResult.success(catalog)),
    ...environments.flatMap((environmentId) => {
      const threads = threadsByEnvironment.get(environmentId) ?? [];
      const shellState = makeShellState(threads);
      return [
        seed(
          environmentCatalog.stateAtom(environmentId),
          AsyncResult.success(CONNECTED_CONNECTION_STATE),
        ),
        seed(environmentShell.stateAtom(environmentId), AsyncResult.success(shellState)),
      ];
    }),
    ...leadRefs.map((leadRef) =>
      seed(
        threadFamilies.familyAtom(leadRef.environmentId, leadRef.threadId),
        AsyncResult.success({ snapshotSequence: 1, threads: [] }),
      ),
    ),
  ];
  const registry = AtomRegistry.make({ initialValues });
  for (const atom of atoms) registry.mount(atom);
  return registry;
}

function renderLeadRowProps(input: {
  readonly leadShell: OrchestrationV2ThreadShell;
  readonly environmentId: EnvironmentId;
  readonly variant: "card" | "outline";
  readonly onThreadActivate: (ref: ScopedThreadRef) => void;
  readonly onThreadClick?: (event: ReactMouseEvent, ref: ScopedThreadRef) => void;
}) {
  return {
    thread: presentThreadShell(input.environmentId, input.leadShell),
    variant: input.variant,
    lastInGroup: input.variant === "outline",
    activeGroup: false,
    layout: DEFAULT_SIDEBAR_ROW_LAYOUT,
    section: "active" as const,
    variantAction: "settle" as const,
    settlementSupported: false,
    snoozeSupported: false,
    pinningSupported: false,
    multiplePullRequestsSupported: false,
    isPinned: false,
    dropVerb: null,
    dragOverPinned: false,
    sweepAction: null,
    snoozedUntil: null,
    wokeAt: null,
    isActive: false,
    isRouteThread: false,
    readOpensPullRequestsInRightPanel: () => false,
    jumpLabel: null,
    environmentLabel: null,
    environmentMachine: "server" as const,
    project: null,
    projectDisplayName: "Convene Web",
    providerEntryByInstanceId: PROVIDERS,
    timestampFormat: "12-hour" as const,
    onThreadClick: input.onThreadClick ?? vi.fn(),
    onThreadActivate: input.onThreadActivate,
    onStartRename: vi.fn(),
    onRenameTitleChange: vi.fn(),
    onCommitRename: vi.fn(),
    onCancelRename: vi.fn(),
    isRenaming: false,
    renamingTitle: "",
    onContextMenu: vi.fn(),
    onSettle: vi.fn(),
    onActionSweepStart: vi.fn(),
    onUnsettle: vi.fn(),
    onSnooze: vi.fn(),
    onUnsnooze: vi.fn(),
    onUnpin: vi.fn(),
    onAcknowledgeWoke: vi.fn(),
  };
}

describe("SidebarSubagentList", () => {
  it("stays collapsed by default, counts attention without double-counting native children, and renders actual or unknown models on expand", async () => {
    using stack = new DisposableStack();
    const leadId = ThreadId.make("lead-migration");
    const leadRef = scopeThreadRef(LOCAL_ENV, leadId);
    const requestTime = DateTime.makeUnsafe("2026-05-12T13:18:00.000Z");

    const leadShell = makeShell({
      id: leadId,
      title: "Verify session index migration script",
      runningSubagentCount: 4,
    });
    const approvalChild = makeShell({
      id: ThreadId.make("sub-approval"),
      title: "Audit rollback SQL",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" },
      latestExecutedModel: "gemini-4-neon",
      status: "waiting",
      activeRunId: RunId.make("run-sub-approval"),
      pendingRuntimeRequest: {
        id: RuntimeRequestId.make("req-approval"),
        kind: "command",
        createdAt: requestTime,
      },
      createdAt: DateTime.makeUnsafe("2026-05-12T13:01:00.000Z"),
    });
    const inputChild = makeShell({
      id: ThreadId.make("sub-input"),
      title: "Confirm retention window",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "claude-opus",
      },
      latestExecutedModel: "claude-opus",
      status: "waiting",
      activeRunId: RunId.make("run-sub-input"),
      pendingRuntimeRequest: {
        id: RuntimeRequestId.make("req-input"),
        kind: "user_input",
        createdAt: requestTime,
      },
      createdAt: DateTime.makeUnsafe("2026-05-12T13:02:00.000Z"),
    });
    const unknownModelChild = makeShell({
      id: ThreadId.make("sub-unknown"),
      title: "Run web unit suite",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.5" },
      latestExecutedModel: null,
      status: "running",
      activeRunId: RunId.make("run-sub-unknown"),
      createdAt: DateTime.makeUnsafe("2026-05-12T13:03:00.000Z"),
    });
    const idleChild = makeShell({
      id: ThreadId.make("sub-idle"),
      title: "Draft rollback notes",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: { instanceId: ProviderInstanceId.make("pi"), model: "gemma-4-31b" },
      latestExecutedModel: "gemma-4-31b",
      status: "completed",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:04:00.000Z"),
    });
    const failedChild = makeShell({
      id: ThreadId.make("sub-failed"),
      title: "Benchmark cold index scan",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" },
      latestExecutedModel: "gpt-5.4",
      status: "failed",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:05:00.000Z"),
    });
    const nativeChild = makeShell({
      id: ThreadId.make("sub-native"),
      title: "Provider native check",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "provider",
      modelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
      },
      latestExecutedModel: "gemini-4-neon",
      status: "waiting",
      activeRunId: RunId.make("run-sub-native"),
      pendingRuntimeRequest: {
        id: RuntimeRequestId.make("req-native"),
        kind: "command",
        createdAt: requestTime,
      },
      createdAt: DateTime.makeUnsafe("2026-05-12T13:06:00.000Z"),
    });
    const remoteChild = makeShell({
      id: ThreadId.make("sub-remote"),
      title: "Remote schema verify",
      delegatedFrom: { ...leadRef, title: leadShell.title },
      createdBy: "agent",
      creationSource: "mcp",
      modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" },
      latestExecutedModel: "claude-sonnet-4-6",
      status: "running",
      activeRunId: RunId.make("run-sub-remote"),
      createdAt: DateTime.makeUnsafe("2026-05-12T13:07:00.000Z"),
    });

    const threadsByEnvironment = new Map<EnvironmentId, ReadonlyArray<OrchestrationV2ThreadShell>>([
      [
        LOCAL_ENV,
        [
          leadShell,
          approvalChild,
          inputChild,
          unknownModelChild,
          idleChild,
          failedChild,
          nativeChild,
        ],
      ],
      [REMOTE_ENV, [remoteChild]],
    ]);

    const registry = createSeededRegistry(threadsByEnvironment, [leadRef]);
    stack.defer(() => registry.dispose());

    const liveSummary = registry.get(environmentThreadShells.leadSubagentSummaryAtom(leadRef));
    expect(liveSummary.totalCount).toBe(7);
    expect(liveSummary.attentionCount).toBe(2);

    const onActivate = vi.fn();
    await using screen = await render(
      <RegistryContext value={registry}>
        <SharedTooltipProvider>
          <ul>
            <SidebarThreadRow
              {...renderLeadRowProps({
                leadShell,
                environmentId: LOCAL_ENV,
                variant: "card",
                onThreadActivate: onActivate,
              })}
            />
          </ul>
        </SharedTooltipProvider>
      </RegistryContext>,
    );

    const toggle = screen.getByTestId(`sidebar-subagent-toggle-${leadId}`);
    await expect.element(toggle).toBeVisible();
    await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
    await expect.element(toggle).toHaveTextContent("7 subagents2 need attention");
    await expect
      .element(screen.getByTestId(`sidebar-subagent-attention-${leadId}`))
      .toHaveTextContent("2 need attention");

    // Collapsed by default: child rows are not rendered.
    await expect
      .element(screen.getByTestId(`sidebar-subagent-list-${leadId}`))
      .not.toBeInTheDocument();
    await expect.element(screen.getByText("Audit rollback SQL")).not.toBeInTheDocument();

    // Expand toggle renders all 7 unique children without navigating the lead row.
    await userEvent.click(toggle);
    expect(onActivate).not.toHaveBeenCalled();
    await expect.element(toggle).toHaveAttribute("aria-expanded", "true");
    await expect.element(screen.getByTestId(`sidebar-subagent-list-${leadId}`)).toBeVisible();

    // Actual executed model differs from requested gpt-5.4 -> shows Gemini 4 Neon, never GPT-5.4.
    const approvalModel = screen.getByTestId("sidebar-subagent-model-sub-approval");
    await expect.element(approvalModel).toHaveTextContent("Gemini 4 Neon");
    expect(approvalModel.element().textContent).not.toContain("GPT-5.4");
    await expect
      .element(screen.getByTestId("sidebar-subagent-status-sub-approval"))
      .toHaveTextContent("Approval");

    // User input child.
    await expect
      .element(screen.getByTestId("sidebar-subagent-status-sub-input"))
      .toHaveTextContent("Input");
    await expect
      .element(screen.getByTestId("sidebar-subagent-model-sub-input"))
      .toHaveTextContent("Claude Opus");

    // Unconfirmed model (null) with requested gpt-5.5 -> strictly "Model unknown".
    const unknownModel = screen.getByTestId("sidebar-subagent-model-sub-unknown");
    await expect.element(unknownModel).toHaveTextContent("Model unknown");
    expect(unknownModel.element().textContent).not.toContain("GPT-5.5");
    await expect
      .element(screen.getByTestId("sidebar-subagent-status-sub-unknown"))
      .toHaveTextContent("Working");

    // Completed/idle, failed, provider-native, and remote delegated children.
    await expect
      .element(screen.getByTestId("sidebar-subagent-status-sub-idle"))
      .toHaveTextContent("Done");
    await expect
      .element(screen.getByTestId("sidebar-subagent-model-sub-idle"))
      .toHaveTextContent("Gemma 4 31B");
    await expect
      .element(screen.getByTestId("sidebar-subagent-status-sub-failed"))
      .toHaveTextContent("Failed");
    const nativeRow = screen.getByTestId("sidebar-subagent-row-sub-native");
    expect(nativeRow.element().textContent).toContain("Native");
    const remoteRow = screen.getByTestId("sidebar-subagent-row-sub-remote");
    expect(remoteRow.element().textContent).toContain("Remote");
    await expect
      .element(screen.getByTestId("sidebar-subagent-model-sub-remote"))
      .toHaveTextContent("Claude Sonnet 4.6");

    // Collapse toggle hides children again.
    await userEvent.click(toggle);
    await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
    await expect
      .element(screen.getByTestId(`sidebar-subagent-list-${leadId}`))
      .not.toBeInTheDocument();
  });

  it("navigates on child click respecting sideThreadOpenTarget and keeps expand state independent across leads", async () => {
    using stack = new DisposableStack();
    const previousSettings = getClientSettings();
    const previousRightPanel = useRightPanelStore.getState();
    stack.defer(() => __setClientSettingsForTests(previousSettings));
    stack.defer(() => useRightPanelStore.setState(previousRightPanel, true));

    const leadAId = ThreadId.make("lead-a");
    const leadBId = ThreadId.make("lead-b");
    const childAId = ThreadId.make("child-a");
    const childBId = ThreadId.make("child-b");
    const leadARef = scopeThreadRef(LOCAL_ENV, leadAId);
    const leadBRef = scopeThreadRef(LOCAL_ENV, leadBId);

    const threadsByEnvironment = new Map<EnvironmentId, ReadonlyArray<OrchestrationV2ThreadShell>>([
      [
        LOCAL_ENV,
        [
          makeShell({ id: leadAId, title: "Lead A" }),
          makeShell({
            id: childAId,
            title: "Child A",
            lineage: {
              rootThreadId: leadAId,
              parentThreadId: leadAId,
              relationshipToParent: "subagent",
            },
            createdBy: "agent",
            creationSource: "mcp",
            latestExecutedModel: "gpt-5.4",
          }),
          makeShell({ id: leadBId, title: "Lead B" }),
          makeShell({
            id: childBId,
            title: "Child B",
            lineage: {
              rootThreadId: leadBId,
              parentThreadId: leadBId,
              relationshipToParent: "subagent",
            },
            createdBy: "agent",
            creationSource: "mcp",
            latestExecutedModel: "claude-opus",
          }),
        ],
      ],
    ]);

    const registry = createSeededRegistry(threadsByEnvironment, [leadARef, leadBRef]);
    stack.defer(() => registry.dispose());

    const summaryA = registry.get(environmentThreadShells.leadSubagentSummaryAtom(leadARef));
    const summaryB = registry.get(environmentThreadShells.leadSubagentSummaryAtom(leadBRef));
    expect(summaryA.totalCount).toBe(1);
    expect(summaryB.totalCount).toBe(1);

    __setClientSettingsForTests({
      ...DEFAULT_CLIENT_SETTINGS,
      sideThreadOpenTarget: "main",
    });

    const onActivate = vi.fn();
    await using screen = await render(
      <RegistryContext value={registry}>
        <div>
          <SidebarSubagentList
            leadRef={leadARef}
            leadRunningSubagentCount={0}
            leadHasPendingSubagentRequest={false}
            isLeadRouteThread={false}
            variant="card"
            providerEntryByInstanceId={PROVIDERS}
            onThreadActivate={onActivate}
          />
          <SidebarSubagentList
            leadRef={leadBRef}
            leadRunningSubagentCount={0}
            leadHasPendingSubagentRequest={false}
            isLeadRouteThread={false}
            variant="card"
            providerEntryByInstanceId={PROVIDERS}
            onThreadActivate={onActivate}
          />
        </div>
      </RegistryContext>,
    );

    // Expanding Lead A leaves Lead B collapsed.
    await userEvent.click(screen.getByTestId(`sidebar-subagent-toggle-${leadAId}`));
    await expect.element(screen.getByTestId(`sidebar-subagent-list-${leadAId}`)).toBeVisible();
    await expect
      .element(screen.getByTestId(`sidebar-subagent-list-${leadBId}`))
      .not.toBeInTheDocument();

    // In "main" preference, clicking Child A navigates directly to Child A.
    await userEvent.click(screen.getByTestId(`sidebar-subagent-row-${childAId}`));
    expect(onActivate).toHaveBeenCalledWith(scopeThreadRef(LOCAL_ENV, childAId));

    // In "panel" preference, clicking Child B opens it in Lead B's right panel and activates Lead B.
    onActivate.mockClear();
    __setClientSettingsForTests({
      ...DEFAULT_CLIENT_SETTINGS,
      sideThreadOpenTarget: "panel",
    });
    await userEvent.click(screen.getByTestId(`sidebar-subagent-toggle-${leadBId}`));
    await userEvent.click(screen.getByTestId(`sidebar-subagent-row-${childBId}`));
    expect(onActivate).toHaveBeenCalledWith(leadBRef);
    const panelState = useRightPanelStore.getState().byThreadKey[scopedThreadKey(leadBRef)];
    expect(panelState?.surfaces.some((surface) => surface.id === `thread:${childBId}`)).toBe(true);
  });

  it("expands inside a SidebarThreadGroup lead li without adding sibling data-thread-item nodes", async () => {
    using stack = new DisposableStack();
    const leadId = ThreadId.make("lead-grouped");
    const childId = ThreadId.make("child-grouped");
    const leadRef = scopeThreadRef(LOCAL_ENV, leadId);
    const leadShell = makeShell({
      id: leadId,
      title: "Grouped lead thread",
      group: { id: "conf-room", name: "Conference Room" },
    });
    const childShell = makeShell({
      id: childId,
      title: "Grouped subagent",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      latestExecutedModel: "gemini-4-neon",
    });
    const groupedThreads = new Map([[LOCAL_ENV, [leadShell, childShell]]]);
    const registry = createSeededRegistry(groupedThreads, [leadRef]);
    stack.defer(() => registry.dispose());

    const groupedSummary = registry.get(environmentThreadShells.leadSubagentSummaryAtom(leadRef));
    expect(groupedSummary.totalCount).toBe(1);

    const presentedLead = presentThreadShell(LOCAL_ENV, leadShell);
    await using screen = await render(
      <RegistryContext value={registry}>
        <SharedTooltipProvider>
          <ul data-testid="grouped-list">
            <SidebarThreadGroup
              outline={{
                id: "group:active:conf-room",
                group: { id: "conf-room", name: "Conference Room" },
                members: [presentedLead],
                partial: false,
                section: "active",
                active: false,
                collapsed: false,
                sharedWakeAt: null,
              }}
              canEdit={false}
              canSettle={false}
              canPin={false}
              onPin={vi.fn()}
              draggable={false}
              contextDrag={false}
              onToggle={vi.fn()}
              onSettle={vi.fn()}
              timestampFormat="12-hour"
              onSnooze={vi.fn()}
              onWake={vi.fn()}
              onEdit={vi.fn()}
              newThreadDestinations={() => []}
              onNewThread={vi.fn()}
              tint={undefined}
            />
            <SidebarThreadRow
              {...renderLeadRowProps({
                leadShell,
                environmentId: LOCAL_ENV,
                variant: "outline",
                onThreadActivate: vi.fn(),
              })}
            />
          </ul>
        </SharedTooltipProvider>
      </RegistryContext>,
    );

    const groupedList = screen.getByTestId("grouped-list").element();
    expect(groupedList.querySelectorAll("[data-thread-item]").length).toBe(1);

    await userEvent.click(screen.getByTestId(`sidebar-subagent-toggle-${leadId}`));
    await expect.element(screen.getByTestId(`sidebar-subagent-row-${childId}`)).toBeVisible();

    // Child subagent lives inside the lead's <li>, adding zero sibling [data-thread-item] nodes.
    const threadItems = groupedList.querySelectorAll("[data-thread-item]");
    expect(threadItems.length).toBe(1);
    const childRowElement = screen.getByTestId(`sidebar-subagent-row-${childId}`).element();
    expect(threadItems[0]?.contains(childRowElement)).toBe(true);
  });

  it("renders configured reasoning effort beside confirmed models, omits unsupported or unknown effort, and exposes provenance tooltip", async () => {
    using stack = new DisposableStack();
    const leadId = ThreadId.make("lead-effort");
    const leadRef = scopeThreadRef(LOCAL_ENV, leadId);

    const leadShell = makeShell({
      id: leadId,
      title: "Effort display lead",
    });
    const geminiHighChild = makeShell({
      id: ThreadId.make("sub-gemini-high"),
      title: "Audit rollback SQL",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      providerInstanceId: ProviderInstanceId.make("antigravity"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-5.4",
        options: [{ id: "reasoningEffort", value: "low" }],
      },
      latestRunModelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
        options: [{ id: "thought_level", value: "high" }],
      },
      latestExecutedModel: "gemini-4-neon",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:01:00.000Z"),
    });
    const claudeMediumChild = makeShell({
      id: ThreadId.make("sub-claude-medium"),
      title: "Confirm retention window",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      providerInstanceId: ProviderInstanceId.make("antigravity"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "claude-opus",
        options: [{ id: "thought_level", value: "medium" }],
      },
      latestRunModelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "claude-opus",
        options: [{ id: "thought_level", value: "medium" }],
      },
      latestExecutedModel: "claude-opus",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:02:00.000Z"),
    });
    const unsupportedChild = makeShell({
      id: ThreadId.make("sub-gemma-unsupported"),
      title: "Summarize rollback notes",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      providerInstanceId: ProviderInstanceId.make("pi"),
      modelSelection: { instanceId: ProviderInstanceId.make("pi"), model: "gemma-4-31b" },
      latestRunModelSelection: {
        instanceId: ProviderInstanceId.make("pi"),
        model: "gemma-4-31b",
        options: [{ id: "reasoningEffort", value: "high" }],
      },
      latestExecutedModel: "gemma-4-31b",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:03:00.000Z"),
    });
    const unconfirmedChild = makeShell({
      id: ThreadId.make("sub-unconfirmed-high"),
      title: "Run web unit suite",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "mcp",
      providerInstanceId: ProviderInstanceId.make("codex"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-5.5",
        options: [{ id: "reasoningEffort", value: "high" }],
      },
      latestRunModelSelection: {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-5.5",
        options: [{ id: "reasoningEffort", value: "high" }],
      },
      latestExecutedModel: null,
      status: "running",
      activeRunId: RunId.make("run-unconfirmed-high"),
      createdAt: DateTime.makeUnsafe("2026-05-12T13:04:00.000Z"),
    });
    const unspecifiedEffortChild = makeShell({
      id: ThreadId.make("sub-unspecified-effort"),
      title: "Provider native check",
      lineage: {
        rootThreadId: leadId,
        parentThreadId: leadId,
        relationshipToParent: "subagent",
      },
      createdBy: "agent",
      creationSource: "provider",
      providerInstanceId: ProviderInstanceId.make("antigravity"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
        options: [{ id: "thought_level", value: "xhigh" }],
      },
      latestRunModelSelection: null,
      latestExecutedModel: "gemini-4-neon",
      createdAt: DateTime.makeUnsafe("2026-05-12T13:05:00.000Z"),
    });

    const registry = createSeededRegistry(
      new Map([
        [
          LOCAL_ENV,
          [
            leadShell,
            geminiHighChild,
            claudeMediumChild,
            unsupportedChild,
            unconfirmedChild,
            unspecifiedEffortChild,
          ],
        ],
      ]),
      [leadRef],
    );
    stack.defer(() => registry.dispose());

    await using screen = await render(
      <RegistryContext value={registry}>
        <SharedTooltipProvider>
          <SidebarSubagentList
            leadRef={leadRef}
            leadRunningSubagentCount={0}
            leadHasPendingSubagentRequest={false}
            isLeadRouteThread={false}
            variant="card"
            providerEntryByInstanceId={PROVIDERS}
            onThreadActivate={vi.fn()}
          />
        </SharedTooltipProvider>
      </RegistryContext>,
    );

    await userEvent.click(screen.getByTestId(`sidebar-subagent-toggle-${leadId}`));

    const geminiModel = screen.getByTestId("sidebar-subagent-model-sub-gemini-high");
    await expect.element(geminiModel).toHaveTextContent("Gemini 4 Neon · High");
    await expect
      .element(geminiModel)
      .toHaveAttribute(
        "aria-label",
        "Executed model: Gemini 4 Neon · Configured effort: High (not provider-confirmed)",
      );

    await expect
      .element(screen.getByTestId("sidebar-subagent-model-sub-claude-medium"))
      .toHaveTextContent("Claude Opus · Medium");

    const gemmaModel = screen.getByTestId("sidebar-subagent-model-sub-gemma-unsupported");
    await expect.element(gemmaModel).toHaveTextContent("Gemma 4 31B");
    await expect.element(gemmaModel).toHaveAttribute("aria-label", "Executed model: Gemma 4 31B");

    const unknownModel = screen.getByTestId("sidebar-subagent-model-sub-unconfirmed-high");
    await expect.element(unknownModel).toHaveTextContent("Model unknown");
    await expect.element(unknownModel).toHaveAttribute("aria-label", "Model unknown");

    const unspecifiedModel = screen.getByTestId("sidebar-subagent-model-sub-unspecified-effort");
    await expect.element(unspecifiedModel).toHaveTextContent("Gemini 4 Neon");
    await expect
      .element(unspecifiedModel)
      .toHaveAttribute("aria-label", "Executed model: Gemini 4 Neon");

    await userEvent.hover(geminiModel);
    await expect
      .element(
        page.getByText(
          "Executed model: Gemini 4 Neon · Configured effort: High (not provider-confirmed)",
        ),
      )
      .toBeVisible();
  });
});
