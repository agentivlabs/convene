import {
  EnvironmentId,
  MessageId,
  ProjectId,
  ProviderInstanceId,
  RunId,
  RuntimeRequestId,
  ThreadId,
  TurnItemId,
  type ModelSelection,
  type OrchestrationProjectShell,
  type OrchestrationV2PendingRuntimeRequestSummary,
  type OrchestrationV2ProjectedTurnItem,
  type OrchestrationV2Run,
  type OrchestrationV2RunStatus,
  type OrchestrationV2ThreadProjection,
  type OrchestrationV2ThreadShell,
  type OrchestrationV2TurnItem,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";

export const OFFLINE_ENVIRONMENT_ID = EnvironmentId.make("env-local");
export const OFFLINE_DEFAULT_PROJECT_ID = ProjectId.make("project-quarterly-ops");
export const OFFLINE_CODEX_INSTANCE = ProviderInstanceId.make("codex");
export const OFFLINE_ANTIGRAVITY_INSTANCE = ProviderInstanceId.make("antigravity");
export const OFFLINE_PI_INSTANCE = ProviderInstanceId.make("pi");
export const OFFLINE_CURSOR_INSTANCE = ProviderInstanceId.make("cursor");
export const OFFLINE_OPENCODE_INSTANCE = ProviderInstanceId.make("opencode");
export const OFFLINE_DEFAULT_MODEL: ModelSelection = {
  instanceId: OFFLINE_CODEX_INSTANCE,
  model: "gpt-5.4",
};

const BASE_NOW_MS = Date.parse("2026-05-12T13:30:00.000Z");

interface SampleMessageSpec {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly timestamp: string;
  readonly streaming?: boolean;
}

export interface SampleThreadSpec {
  readonly id: string;
  readonly projectId: string;
  readonly title: string;
  readonly branch: string | null;
  readonly status: OrchestrationV2ThreadShell["status"];
  readonly updatedAt: string;
  readonly lastVisitedAt?: string | null;
  readonly lastError?: string | null;
  readonly parentThreadId?: string | null;
  readonly createdBy?: OrchestrationV2ThreadShell["createdBy"];
  readonly creationSource?: OrchestrationV2ThreadShell["creationSource"];
  readonly providerInstanceId?: ProviderInstanceId;
  readonly modelSelection?: ModelSelection;
  readonly latestRunModelSelection?: ModelSelection | null;
  readonly latestExecutedModel?: string | null;
  readonly runningSubagentCount?: number;
  readonly activityRunStatus?: OrchestrationV2ThreadShell["activityRunStatus"];
  readonly pendingRuntimeRequest?: {
    readonly id: string;
    readonly kind: OrchestrationV2PendingRuntimeRequestSummary["kind"];
    readonly createdAt: string;
  } | null;
  readonly messages: ReadonlyArray<SampleMessageSpec>;
}

const SAMPLE_PROJECTS: ReadonlyArray<OrchestrationProjectShell> = [
  {
    id: OFFLINE_DEFAULT_PROJECT_ID,
    title: "Quarterly Ops",
    workspaceRoot: "/Users/alex/Workspace/quarterly-ops",
    repositoryIdentity: null,
    defaultModelSelection: null,
    projectIcon: { kind: "monogram", text: "QO", color: "indigo" },
    scripts: [],
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-12T13:30:00.000Z",
  },
  {
    id: ProjectId.make("project-people-hiring"),
    title: "People & Hiring",
    workspaceRoot: "/Users/alex/Workspace/people-hiring",
    repositoryIdentity: null,
    defaultModelSelection: null,
    projectIcon: { kind: "monogram", text: "PH", color: "blue" },
    scripts: [],
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-12T13:18:00.000Z",
  },
  {
    id: ProjectId.make("project-facilities"),
    title: "Facilities",
    workspaceRoot: "/Users/alex/Workspace/facilities",
    repositoryIdentity: null,
    defaultModelSelection: null,
    projectIcon: { kind: "monogram", text: "FA", color: "teal" },
    scripts: [],
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-12T13:29:00.000Z",
  },
  {
    id: ProjectId.make("project-team-notes"),
    title: "Team Notes",
    workspaceRoot: "/Users/alex/Workspace/team-notes",
    repositoryIdentity: null,
    defaultModelSelection: null,
    projectIcon: { kind: "monogram", text: "TN", color: "emerald" },
    scripts: [],
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-12T12:00:00.000Z",
  },
];

const SAMPLE_THREADS: ReadonlyArray<SampleThreadSpec> = [
  {
    id: "thread-onboarding-packet",
    projectId: "project-people-hiring",
    title: "Prepare Q3 new-hire onboarding packet",
    branch: null,
    status: "waiting",
    updatedAt: "2026-05-12T13:18:00.000Z",
    latestExecutedModel: "gpt-5.4",
    runningSubagentCount: 3,
    pendingRuntimeRequest: {
      id: "req-approval-1",
      kind: "file-change",
      createdAt: "2026-05-12T13:18:00.000Z",
    },
    messages: [
      {
        id: "m-approval-1",
        role: "user",
        text: "Review the Q3 new-hire onboarding folder and flag any outdated dates or missing checklist items before we save the updated packet.",
        timestamp: "2026-05-12T13:15:00.000Z",
      },
      {
        id: "m-approval-2",
        role: "assistant",
        text:
          "I reviewed the files in `onboarding/q3-packet/` and listed the updates needed before publishing internally:\n\n" +
          "- Updated the paid time off summary to match the current handbook dates\n" +
          "- Flagged the laptop request form for confirmation of the July start date\n" +
          "- Summarized the first-week orientation schedule into a one-page handout\n\n" +
          "Ready to save the updated draft packet once you approve the file changes.",
        timestamp: "2026-05-12T13:17:50.000Z",
      },
    ],
  },
  // Subagents under Lead 1 ("Prepare Q3 new-hire onboarding packet")
  {
    id: "subagent-pto-policy",
    projectId: "project-people-hiring",
    parentThreadId: "thread-onboarding-packet",
    createdBy: "agent",
    creationSource: "mcp",
    providerInstanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
    modelSelection: {
      instanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
      model: "gemini-4-neon",
      options: [{ id: "thought_level", value: "high" }],
    },
    latestRunModelSelection: {
      instanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
      model: "gemini-4-neon",
      options: [{ id: "thought_level", value: "high" }],
    },
    latestExecutedModel: "gemini-4-neon",
    title: "Verify updated PTO policy section",
    branch: null,
    status: "waiting",
    activityRunStatus: "waiting",
    updatedAt: "2026-05-12T13:17:40.000Z",
    pendingRuntimeRequest: {
      id: "req-sub-approval-1",
      kind: "file-change",
      createdAt: "2026-05-12T13:17:40.000Z",
    },
    messages: [
      {
        id: "m-sub-audit-1",
        role: "user",
        text: "Compare the PTO section in the onboarding packet against the current employee handbook and prepare the edits.",
        timestamp: "2026-05-12T13:15:30.000Z",
      },
      {
        id: "m-sub-audit-2",
        role: "assistant",
        text: "Found two carryover dates still referencing last year. Prepared the updated summary and awaiting approval to save the revision.",
        timestamp: "2026-05-12T13:17:40.000Z",
      },
    ],
  },
  {
    id: "subagent-equipment-dates",
    projectId: "project-people-hiring",
    parentThreadId: "thread-onboarding-packet",
    createdBy: "agent",
    creationSource: "mcp",
    providerInstanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
    modelSelection: {
      instanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
      model: "claude-opus",
      options: [{ id: "thought_level", value: "medium" }],
    },
    latestRunModelSelection: {
      instanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
      model: "claude-opus",
      options: [{ id: "thought_level", value: "medium" }],
    },
    latestExecutedModel: "claude-opus",
    title: "Confirm equipment checklist lead time",
    branch: null,
    status: "waiting",
    activityRunStatus: "waiting",
    updatedAt: "2026-05-12T13:17:45.000Z",
    pendingRuntimeRequest: {
      id: "req-sub-input-1",
      kind: "user_input",
      createdAt: "2026-05-12T13:17:45.000Z",
    },
    messages: [
      {
        id: "m-sub-bench-1",
        role: "user",
        text: "Check the IT equipment request form and verify how many business days of lead time we list for remote hires.",
        timestamp: "2026-05-12T13:16:00.000Z",
      },
      {
        id: "m-sub-bench-2",
        role: "assistant",
        text: "The form lists 5 business days while the manager checklist says 10 business days. Should both documents standardize on 10 business days?",
        timestamp: "2026-05-12T13:17:45.000Z",
      },
    ],
  },
  {
    id: "subagent-welcome-links",
    projectId: "project-people-hiring",
    parentThreadId: "thread-onboarding-packet",
    createdBy: "agent",
    creationSource: "mcp",
    providerInstanceId: OFFLINE_CODEX_INSTANCE,
    modelSelection: {
      instanceId: OFFLINE_CODEX_INSTANCE,
      model: "gpt-5.5",
      options: [{ id: "reasoningEffort", value: "high" }],
    },
    latestRunModelSelection: {
      instanceId: OFFLINE_CODEX_INSTANCE,
      model: "gpt-5.5",
      options: [{ id: "reasoningEffort", value: "high" }],
    },
    latestExecutedModel: null,
    title: "Check welcome letter links and dates",
    branch: null,
    status: "running",
    activityRunStatus: "running",
    updatedAt: "2026-05-12T13:17:55.000Z",
    messages: [
      {
        id: "m-sub-tests-1",
        role: "user",
        text: "Check every link and calendar date in the welcome letter draft for the July cohort.",
        timestamp: "2026-05-12T13:16:30.000Z",
      },
      {
        id: "m-sub-tests-2",
        role: "assistant",
        text: "Reviewing the intranet links and orientation room reservations now.",
        timestamp: "2026-05-12T13:17:55.000Z",
      },
    ],
  },
  {
    id: "subagent-orientation-summary",
    projectId: "project-people-hiring",
    parentThreadId: "thread-onboarding-packet",
    createdBy: "agent",
    creationSource: "mcp",
    providerInstanceId: OFFLINE_PI_INSTANCE,
    modelSelection: { instanceId: OFFLINE_PI_INSTANCE, model: "gemma-4-31b" },
    latestRunModelSelection: { instanceId: OFFLINE_PI_INSTANCE, model: "gemma-4-31b" },
    latestExecutedModel: "gemma-4-31b",
    title: "Summarize first-week orientation schedule",
    branch: null,
    status: "completed",
    activityRunStatus: null,
    updatedAt: "2026-05-12T13:17:10.000Z",
    lastVisitedAt: "2026-05-12T13:17:20.000Z",
    messages: [
      {
        id: "m-sub-notes-1",
        role: "user",
        text: "Turn the first-week orientation notes into a short day-by-day summary for new hires.",
        timestamp: "2026-05-12T13:16:10.000Z",
      },
      {
        id: "m-sub-notes-2",
        role: "assistant",
        text: "Summary ready: Monday badge pickup and workspace setup, Tuesday benefits walkthrough, Wednesday team lunches, Thursday tool intro, Friday Q&A.",
        timestamp: "2026-05-12T13:17:10.000Z",
      },
    ],
  },
  {
    id: "thread-travel-guidelines",
    projectId: "project-people-hiring",
    title: "Update travel reimbursement guidelines",
    branch: null,
    status: "completed",
    updatedAt: "2026-05-12T13:05:00.000Z",
    lastVisitedAt: "2026-05-12T12:30:00.000Z",
    messages: [
      {
        id: "m-focus-1",
        role: "user",
        text: "Update the meal per-diem table and receipt submission steps in the travel guidelines.",
        timestamp: "2026-05-12T12:58:00.000Z",
      },
      {
        id: "m-focus-2",
        role: "assistant",
        text:
          "Updated the per-diem table for Q3 and clarified the 14-day receipt submission window in `travel-guidelines.md`.\n\n" +
          "- Checked regional meal limits against the finance sheet\n" +
          "- Added a short example of itemized hotel receipts",
        timestamp: "2026-05-12T13:04:55.000Z",
      },
    ],
  },
  {
    id: "thread-safety-checklist",
    projectId: "project-people-hiring",
    title: "Organize annual safety drill checklist",
    branch: null,
    status: "running",
    updatedAt: "2026-05-12T13:27:00.000Z",
    messages: [
      {
        id: "m-matrix-1",
        role: "user",
        text: "Compile the floor warden roster and assembly map notes for next month's safety drill.",
        timestamp: "2026-05-12T13:24:00.000Z",
      },
      {
        id: "m-matrix-2",
        role: "assistant",
        text: "Cross-checking floor 2 and floor 3 warden assignments against the latest seating directory now.",
        timestamp: "2026-05-12T13:26:50.000Z",
      },
    ],
  },
  {
    id: "thread-all-hands-agenda",
    projectId: "project-people-hiring",
    title: "Draft monthly all-hands agenda notes",
    branch: null,
    status: "completed",
    updatedAt: "2026-05-12T10:15:00.000Z",
    lastVisitedAt: "2026-05-12T10:30:00.000Z",
    messages: [
      {
        id: "m-time-1",
        role: "user",
        text: "Combine department highlights into a 30-minute all-hands agenda.",
        timestamp: "2026-05-12T10:05:00.000Z",
      },
      {
        id: "m-time-2",
        role: "assistant",
        text: "Combined the four department updates into a timed agenda with 10 minutes reserved for open Q&A.",
        timestamp: "2026-05-12T10:14:58.000Z",
      },
    ],
  },
  {
    id: "thread-badge-roster",
    projectId: "project-people-hiring",
    title: "Import badge access roster export",
    branch: null,
    status: "failed",
    updatedAt: "2026-05-12T11:40:00.000Z",
    lastError: "Column header mismatch in exported roster CSV.",
    messages: [
      {
        id: "m-pw-1",
        role: "user",
        text: "Match the building badge export against our active staff list and highlight missing floor permissions.",
        timestamp: "2026-05-12T11:35:00.000Z",
      },
      {
        id: "m-pw-2",
        role: "assistant",
        text: "Stopped before comparing rows because `badge-export.csv` is missing the `Department` column header expected by the roster template.",
        timestamp: "2026-05-12T11:39:50.000Z",
      },
    ],
  },
  {
    id: "thread-office-move-quotes",
    projectId: "project-facilities",
    title: "Compare office move vendor schedules",
    branch: null,
    status: "waiting",
    updatedAt: "2026-05-12T13:29:00.000Z",
    latestExecutedModel: "gpt-5.4",
    runningSubagentCount: 2,
    pendingRuntimeRequest: {
      id: "req-docs-1",
      kind: "file-change",
      createdAt: "2026-05-12T13:29:00.000Z",
    },
    messages: [
      {
        id: "m-docs-1",
        role: "user",
        text: "Compare the weekend moving schedules from the three moving companies and summarize loading-dock requirements.",
        timestamp: "2026-05-12T13:28:00.000Z",
      },
      {
        id: "m-docs-2",
        role: "assistant",
        text: "Reviewed all three move proposals and noted the Saturday freight-elevator window. Ready to save the comparison sheet after approval.",
        timestamp: "2026-05-12T13:29:00.000Z",
      },
    ],
  },
  // Subagents under Lead 2 ("Compare office move vendor schedules")
  {
    id: "subagent-move-insurance",
    projectId: "project-facilities",
    parentThreadId: "thread-office-move-quotes",
    createdBy: "agent",
    creationSource: "provider",
    providerInstanceId: OFFLINE_ANTIGRAVITY_INSTANCE,
    modelSelection: { instanceId: OFFLINE_ANTIGRAVITY_INSTANCE, model: "gemini-4-neon" },
    latestRunModelSelection: null,
    latestExecutedModel: "gemini-4-neon",
    title: "Check weekend move insurance certificates",
    branch: null,
    status: "waiting",
    activityRunStatus: "waiting",
    updatedAt: "2026-05-12T13:28:40.000Z",
    pendingRuntimeRequest: {
      id: "req-docs-native-1",
      kind: "file-change",
      createdAt: "2026-05-12T13:28:40.000Z",
    },
    messages: [
      {
        id: "m-docs-sub-native-1",
        role: "user",
        text: "Verify whether each mover's certificate of insurance covers the building management's weekend window.",
        timestamp: "2026-05-12T13:28:15.000Z",
      },
      {
        id: "m-docs-sub-native-2",
        role: "assistant",
        text: "Two certificates match the weekend window; one expires three days before move-in and needs a renewal copy.",
        timestamp: "2026-05-12T13:28:40.000Z",
      },
    ],
  },
  {
    id: "subagent-floor-plan",
    projectId: "project-facilities",
    parentThreadId: "thread-office-move-quotes",
    createdBy: "agent",
    creationSource: "mcp",
    providerInstanceId: OFFLINE_CURSOR_INSTANCE,
    modelSelection: { instanceId: OFFLINE_CURSOR_INSTANCE, model: "composer" },
    latestRunModelSelection: { instanceId: OFFLINE_CURSOR_INSTANCE, model: "composer" },
    latestExecutedModel: "composer",
    title: "Approve updated floor-plan seating summary",
    branch: null,
    status: "waiting",
    activityRunStatus: "waiting",
    updatedAt: "2026-05-12T13:28:50.000Z",
    pendingRuntimeRequest: {
      id: "req-docs-sub-1",
      kind: "file-change",
      createdAt: "2026-05-12T13:28:50.000Z",
    },
    messages: [
      {
        id: "m-docs-sub-schema-1",
        role: "user",
        text: "Prepare the updated floor-plan seating table with desk labels for each team.",
        timestamp: "2026-05-12T13:28:25.000Z",
      },
      {
        id: "m-docs-sub-schema-2",
        role: "assistant",
        text: "Updated the seating chart for 42 desks across three rooms. Waiting for approval to save the summary.",
        timestamp: "2026-05-12T13:28:50.000Z",
      },
    ],
  },
  {
    id: "thread-holiday-schedule",
    projectId: "project-facilities",
    title: "Publish summer holiday office schedule",
    branch: null,
    status: "completed",
    updatedAt: "2026-05-12T12:00:00.000Z",
    lastVisitedAt: "2026-05-12T12:15:00.000Z",
    messages: [
      {
        id: "m-docs-fin-1",
        role: "user",
        text: "Draft the summer holiday office hours notice and mailroom pickup schedule.",
        timestamp: "2026-05-12T11:55:00.000Z",
      },
      {
        id: "m-docs-fin-2",
        role: "assistant",
        text: "Drafted the holiday hours notice with front-desk coverage times and adjusted package delivery cutoffs.",
        timestamp: "2026-05-12T12:00:00.000Z",
      },
    ],
  },
];

function shiftIso(iso: string, offsetMs: number): string {
  return new Date(Date.parse(iso) + offsetMs).toISOString();
}

function shiftDateTime(iso: string, offsetMs: number): DateTime.Utc {
  return DateTime.makeUnsafe(shiftIso(iso, offsetMs));
}

function toRunStatus(status: OrchestrationV2ThreadShell["status"]): OrchestrationV2RunStatus {
  return status === "idle" ? "completed" : status;
}

export interface OfflineWorkspaceDataset {
  readonly projects: ReadonlyArray<OrchestrationProjectShell>;
  readonly threadShells: ReadonlyArray<OrchestrationV2ThreadShell>;
  readonly projectionsByThreadId: ReadonlyMap<ThreadId, OrchestrationV2ThreadProjection>;
}

export function createOfflineWorkspaceDataset(
  workspaceProjects = SAMPLE_PROJECTS,
  workspaceThreads = SAMPLE_THREADS,
  offsetMs = Date.now() - BASE_NOW_MS,
): OfflineWorkspaceDataset {
  const projects: OrchestrationProjectShell[] = workspaceProjects.map((project) => ({
    ...project,
    createdAt: shiftIso(project.createdAt, offsetMs),
    updatedAt: shiftIso(project.updatedAt, offsetMs),
  }));

  const threadShells: OrchestrationV2ThreadShell[] = [];
  const projectionsByThreadId = new Map<ThreadId, OrchestrationV2ThreadProjection>();

  for (const spec of workspaceThreads) {
    const threadId = ThreadId.make(spec.id);
    const projectId = ProjectId.make(spec.projectId);
    const parentThreadId = spec.parentThreadId ? ThreadId.make(spec.parentThreadId) : null;
    const providerInstanceId = spec.providerInstanceId ?? OFFLINE_CODEX_INSTANCE;
    const modelSelection = spec.modelSelection ?? OFFLINE_DEFAULT_MODEL;
    const createdBy = spec.createdBy ?? "user";
    const creationSource = spec.creationSource ?? "web";
    const latestRunId =
      spec.messages.length > 0 || spec.status !== "idle" ? RunId.make(`run-${spec.id}`) : null;
    const activeRunId = spec.status === "waiting" || spec.status === "running" ? latestRunId : null;

    const updatedAt = shiftDateTime(spec.updatedAt, offsetMs);
    const createdAt = shiftDateTime(spec.messages[0]?.timestamp ?? spec.updatedAt, offsetMs);
    const completedAt = spec.status === "completed" || spec.status === "failed" ? updatedAt : null;

    const pendingRuntimeRequest =
      spec.pendingRuntimeRequest == null
        ? null
        : {
            id: RuntimeRequestId.make(spec.pendingRuntimeRequest.id),
            kind: spec.pendingRuntimeRequest.kind,
            createdAt: shiftDateTime(spec.pendingRuntimeRequest.createdAt, offsetMs),
          };

    const lastMessage = spec.messages.at(-1) ?? null;
    const latestVisibleMessage =
      lastMessage === null
        ? null
        : {
            id: MessageId.make(lastMessage.id),
            role: lastMessage.role,
            text: lastMessage.text,
            updatedAt: shiftDateTime(lastMessage.timestamp, offsetMs),
          };

    const firstUserMessage = spec.messages.find((entry) => entry.role === "user") ?? null;
    const latestUserMessageAt =
      firstUserMessage === null ? null : shiftDateTime(firstUserMessage.timestamp, offsetMs);
    const lastVisitedAt =
      spec.lastVisitedAt == null ? null : shiftDateTime(spec.lastVisitedAt, offsetMs);

    const turnItems: OrchestrationV2TurnItem[] =
      latestRunId === null
        ? []
        : spec.messages.map((message, index) => {
            const stamp = shiftDateTime(message.timestamp, offsetMs);
            const common = {
              id: TurnItemId.make(`item-${message.id}`),
              threadId,
              runId: latestRunId,
              nodeId: null,
              providerThreadId: null,
              providerTurnId: null,
              nativeItemRef: null,
              parentItemId: null,
              ordinal: index,
              status: "completed" as const,
              title: null,
              startedAt: stamp,
              completedAt: stamp,
              updatedAt: stamp,
            };
            if (message.role === "user") {
              return {
                ...common,
                type: "user_message",
                messageId: MessageId.make(message.id),
                text: message.text,
                attachments: [],
                inputIntent: "turn_start",
                createdBy,
                creationSource,
              } satisfies OrchestrationV2TurnItem;
            }
            return {
              ...common,
              type: "assistant_message",
              messageId: MessageId.make(message.id),
              text: message.text,
              streaming: message.streaming === true,
            } satisfies OrchestrationV2TurnItem;
          });

    const visibleTurnItems: OrchestrationV2ProjectedTurnItem[] = turnItems.map(
      (item, position) => ({
        position,
        visibility: "local",
        sourceThreadId: threadId,
        sourceItemId: item.id,
        item,
      }),
    );

    const latestRunModelSelection =
      spec.latestRunModelSelection !== undefined
        ? spec.latestRunModelSelection
        : latestRunId !== null
          ? modelSelection
          : null;
    const runs: OrchestrationV2Run[] =
      latestRunId === null
        ? []
        : [
            {
              id: latestRunId,
              threadId,
              ordinal: 1,
              providerInstanceId,
              modelSelection: latestRunModelSelection ?? modelSelection,
              providerThreadId: null,
              userMessageId: MessageId.make(firstUserMessage?.id ?? `msg-user-${spec.id}`),
              rootNodeId: null,
              activeAttemptId: null,
              status: toRunStatus(spec.status),
              requestedAt: createdAt,
              startedAt: createdAt,
              completedAt,
              checkpointId: null,
              contextHandoffId: null,
            },
          ];

    const lineage: OrchestrationV2ThreadShell["lineage"] =
      parentThreadId === null
        ? {
            rootThreadId: threadId,
            parentThreadId: null,
            relationshipToParent: null,
          }
        : {
            rootThreadId: parentThreadId,
            parentThreadId,
            relationshipToParent: "subagent",
          };

    const shell: OrchestrationV2ThreadShell = {
      id: threadId,
      projectId,
      title: spec.title,
      providerInstanceId,
      modelSelection,
      runtimeMode: "full-access",
      interactionMode: "default",
      branch: spec.branch,
      worktreePath: null,
      lineage,
      forkedFrom: null,
      activeProviderThreadId: null,
      createdBy,
      creationSource,
      latestRunId,
      ...(spec.latestExecutedModel !== undefined
        ? { latestExecutedModel: spec.latestExecutedModel }
        : {}),
      latestRunModelSelection,
      latestRunRequestedAt: latestRunId === null ? null : createdAt,
      latestRunStartedAt: latestRunId === null ? null : createdAt,
      latestRunCompletedAt: completedAt,
      activeRunId,
      ...(spec.activityRunStatus !== undefined
        ? { activityRunStatus: spec.activityRunStatus }
        : {}),
      status: spec.status,
      ...(spec.lastError != null ? { lastError: spec.lastError } : {}),
      pendingRuntimeRequest,
      ...(spec.runningSubagentCount !== undefined
        ? { runningSubagentCount: spec.runningSubagentCount }
        : {}),
      latestVisibleMessage,
      latestUserMessageAt,
      hasActionableProposedPlan: false,
      itemCount: turnItems.length,
      visibleItemCount: visibleTurnItems.length,
      createdAt,
      updatedAt,
      archivedAt: null,
      settledOverride: null,
      settledAt: null,
      lastVisitedAt,
      deletedAt: null,
    };

    const projection: OrchestrationV2ThreadProjection = {
      thread: {
        id: shell.id,
        projectId: shell.projectId,
        title: shell.title,
        providerInstanceId: shell.providerInstanceId,
        modelSelection: shell.modelSelection,
        runtimeMode: shell.runtimeMode,
        interactionMode: shell.interactionMode,
        branch: shell.branch,
        worktreePath: shell.worktreePath,
        activeProviderThreadId: shell.activeProviderThreadId,
        lineage: shell.lineage,
        forkedFrom: null,
        createdBy: shell.createdBy,
        creationSource: shell.creationSource,
        createdAt: shell.createdAt,
        updatedAt: shell.updatedAt,
        archivedAt: null,
        settledOverride: null,
        settledAt: null,
        lastVisitedAt,
        deletedAt: null,
      },
      runs,
      attempts: [],
      nodes: [],
      subagents: [],
      providerSessions: [],
      providerThreads: [],
      providerTurns: [],
      runtimeRequests: [],
      messages: [],
      plans: [],
      turnItems,
      checkpointScopes: [],
      checkpoints: [],
      contextHandoffs: [],
      contextTransfers: [],
      visibleTurnItems,
      updatedAt,
    };

    threadShells.push(shell);
    projectionsByThreadId.set(threadId, projection);
  }

  return { projects, threadShells, projectionsByThreadId };
}
