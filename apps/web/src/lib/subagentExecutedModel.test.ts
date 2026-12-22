import { presentThreadShell } from "@t3tools/client-runtime/state/shell";
import type { LeadSubagentEntry } from "@t3tools/client-runtime/state/threads";
import {
  EnvironmentId,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  RuntimeRequestId,
  ThreadId,
  type OrchestrationV2ThreadShell,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";

import { resolveSubagentChildStatusKind } from "../components/sidebar/SidebarSubagentList";
import {
  formatExecutedModelLabel,
  formatExecutedModelWithEffortLabel,
  resolveSubagentModelAndEffort,
  type ExecutedModelCatalogProvider,
} from "./subagentExecutedModel";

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
        { id: "none", label: "None" },
        { id: "off", label: "Off" },
        { id: "auto", label: "Auto" },
        { id: "default", label: "Default" },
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

const OPENCODE_VARIANT_CAPABILITIES = {
  optionDescriptors: [
    {
      id: "variant",
      label: "Variant",
      type: "select" as const,
      role: "reasoning" as const,
      currentValue: "t3:default",
      options: [
        { id: "t3:default", label: "Default" },
        { id: "high", label: "High" },
      ],
    },
  ],
};

const CODEX_PROVIDER: ExecutedModelCatalogProvider = {
  instanceId: ProviderInstanceId.make("codex"),
  driverKind: ProviderDriverKind.make("codex"),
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
};

const ANTIGRAVITY_PROVIDER: ExecutedModelCatalogProvider = {
  instanceId: ProviderInstanceId.make("antigravity"),
  driver: ProviderDriverKind.make("antigravity"),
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
};

const PI_PROVIDER: ExecutedModelCatalogProvider = {
  instanceId: ProviderInstanceId.make("pi"),
  driverKind: ProviderDriverKind.make("pi"),
  models: [{ slug: "gemma-4-31b", name: "Gemma 4 31B", isCustom: false, capabilities: null }],
};

const OPENCODE_PROVIDER: ExecutedModelCatalogProvider = {
  instanceId: ProviderInstanceId.make("opencode"),
  driverKind: ProviderDriverKind.make("opencode"),
  models: [
    {
      slug: "opencode-reasoner",
      name: "OpenCode Reasoner",
      isCustom: false,
      capabilities: OPENCODE_VARIANT_CAPABILITIES,
    },
  ],
};

const CLAUDE_PROVIDER: ExecutedModelCatalogProvider = {
  instanceId: ProviderInstanceId.make("anthropic"),
  driverKind: ProviderDriverKind.make("claudeAgent"),
  models: [
    {
      slug: "claude-opus-4-6",
      name: "Claude Opus",
      subProvider: "Anthropic",
      isCustom: false,
      capabilities: null,
    },
    {
      slug: "claude-sonnet-4-6",
      name: "Claude Sonnet",
      subProvider: "Anthropic",
      isCustom: false,
      capabilities: null,
    },
  ],
};

function makeSubagentShell(
  overrides: Partial<OrchestrationV2ThreadShell> = {},
): OrchestrationV2ThreadShell {
  const now = DateTime.makeUnsafe("2026-05-12T13:00:00.000Z");
  const id = overrides.id ?? ThreadId.make("subagent-1");
  const parentId = ThreadId.make("lead-1");
  return {
    id,
    projectId: ProjectId.make("project-1"),
    title: "Child task",
    providerInstanceId: ProviderInstanceId.make("codex"),
    modelSelection: {
      instanceId: ProviderInstanceId.make("codex"),
      model: "gpt-5.4",
    },
    runtimeMode: "full-access",
    interactionMode: "default",
    branch: null,
    worktreePath: null,
    lineage: {
      rootThreadId: parentId,
      parentThreadId: parentId,
      relationshipToParent: "subagent",
    },
    forkedFrom: null,
    activeProviderThreadId: null,
    createdBy: "agent",
    creationSource: "mcp",
    latestRunId: RunId.make("run-1"),
    latestExecutedModel: null,
    activeRunId: null,
    status: "completed",
    pendingRuntimeRequest: null,
    latestVisibleMessage: null,
    latestUserMessageAt: null,
    hasActionableProposedPlan: false,
    itemCount: 1,
    visibleItemCount: 1,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
    settledOverride: null,
    settledAt: null,
    lastVisitedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

function makeEntry(
  shellOverrides: Partial<OrchestrationV2ThreadShell>,
  needsAttention: LeadSubagentEntry["needsAttention"] = null,
): LeadSubagentEntry {
  const environmentId = EnvironmentId.make("env-local");
  const source = makeSubagentShell(shellOverrides);
  const thread = presentThreadShell(environmentId, source);
  return {
    ref: { environmentId, threadId: source.id },
    thread,
    kind: "delegated_local",
    depth: 1,
    needsAttention,
    executedModel: source.latestExecutedModel ?? null,
    runModelSelection: thread.latestRunModelSelection,
  };
}

describe("formatExecutedModelLabel", () => {
  it("formats confirmed executed models using primary and fallback provider catalogs", () => {
    expect(
      formatExecutedModelLabel({
        executedModel: "gpt-5.4",
        primaryProvider: CODEX_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("GPT-5.4");

    // Child requested Codex, but provider actually ran Gemini 4 Neon from another catalog.
    expect(
      formatExecutedModelLabel({
        executedModel: "gemini-4-neon",
        primaryProvider: CODEX_PROVIDER,
        fallbackProviders: [CODEX_PROVIDER, ANTIGRAVITY_PROVIDER, PI_PROVIDER],
        unknownLabel: "Model unknown",
      }),
    ).toBe("Gemini 4 Neon");

    expect(
      formatExecutedModelLabel({
        executedModel: "gemma-4-31b",
        primaryProvider: CODEX_PROVIDER,
        fallbackProviders: [CODEX_PROVIDER, ANTIGRAVITY_PROVIDER, PI_PROVIDER],
        unknownLabel: "Model unknown",
      }),
    ).toBe("Gemma 4 31B");

    // Preserve family prefixes (never strip "Claude " or "Gemini ").
    expect(
      formatExecutedModelLabel({
        executedModel: "claude-opus-4-6",
        primaryProvider: CLAUDE_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("Claude Opus");
  });

  it("falls back to slug formatting when not in any catalog and never returns requested model", () => {
    expect(
      formatExecutedModelLabel({
        executedModel: "claude-sonnet-4-6",
        primaryProvider: CODEX_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("Claude Sonnet 4.6");
  });

  it("returns exact unknownLabel whenever executedModel is null, undefined, or blank", () => {
    for (const value of [null, undefined, "", "   "]) {
      expect(
        formatExecutedModelLabel({
          executedModel: value,
          primaryProvider: CODEX_PROVIDER,
          fallbackProviders: [ANTIGRAVITY_PROVIDER],
          unknownLabel: "Model unknown",
        }),
      ).toBe("Model unknown");
    }
  });
});

describe("resolveSubagentModelAndEffort", () => {
  it("appends configured effort when executed model matches runModelSelection and marks provenance configured", () => {
    const resolved = resolveSubagentModelAndEffort({
      executedModel: "gemini-4-neon",
      runModelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
        options: [{ id: "thought_level", value: "high" }],
      },
      primaryProvider: ANTIGRAVITY_PROVIDER,
      unknownLabel: "Model unknown",
    });

    expect(resolved).toEqual({
      hasConfirmedModel: true,
      modelSlug: "gemini-4-neon",
      modelLabel: "Gemini 4 Neon",
      effortLabel: "High",
      effortProvenance: "configured",
      displayLabel: "Gemini 4 Neon · High",
    });
  });

  it("omits effort suffix when the model has no reasoning descriptors", () => {
    expect(
      resolveSubagentModelAndEffort({
        executedModel: "gemma-4-31b",
        runModelSelection: {
          instanceId: ProviderInstanceId.make("pi"),
          model: "gemma-4-31b",
          options: [{ id: "reasoningEffort", value: "high" }],
        },
        primaryProvider: PI_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toMatchObject({
      modelLabel: "Gemma 4 31B",
      effortLabel: null,
      effortProvenance: null,
      displayLabel: "Gemma 4 31B",
    });
  });

  it("omits effort suffix when effort option is omitted, never inheriting catalog defaults", () => {
    expect(
      formatExecutedModelWithEffortLabel({
        executedModel: "gemini-4-neon",
        runModelSelection: {
          instanceId: ProviderInstanceId.make("antigravity"),
          model: "gemini-4-neon",
        },
        primaryProvider: ANTIGRAVITY_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("Gemini 4 Neon");

    // Variant descriptors map an omitted choice to "Default"; never surface that as effort.
    expect(
      formatExecutedModelWithEffortLabel({
        executedModel: "opencode-reasoner",
        runModelSelection: {
          instanceId: ProviderInstanceId.make("opencode"),
          model: "opencode-reasoner",
        },
        primaryProvider: OPENCODE_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("OpenCode Reasoner");
  });

  it("omits non-meaningful effort values such as default, auto, off, none, and blank", () => {
    for (const value of ["", "default", "auto", "off", "none"]) {
      expect(
        formatExecutedModelWithEffortLabel({
          executedModel: "gpt-5.4",
          runModelSelection: {
            instanceId: ProviderInstanceId.make("codex"),
            model: "gpt-5.4",
            options: [{ id: "reasoningEffort", value }],
          },
          primaryProvider: CODEX_PROVIDER,
          unknownLabel: "Model unknown",
        }),
      ).toBe("GPT-5.4");
    }
  });

  it("omits effort when executed model differs from runModelSelection.model", () => {
    expect(
      resolveSubagentModelAndEffort({
        executedModel: "gemini-4-neon",
        runModelSelection: {
          instanceId: ProviderInstanceId.make("codex"),
          model: "gpt-5.4",
          options: [{ id: "reasoningEffort", value: "high" }],
        },
        primaryProvider: CODEX_PROVIDER,
        fallbackProviders: [CODEX_PROVIDER, ANTIGRAVITY_PROVIDER],
        unknownLabel: "Model unknown",
      }),
    ).toMatchObject({
      modelLabel: "Gemini 4 Neon",
      effortLabel: null,
      effortProvenance: null,
      displayLabel: "Gemini 4 Neon",
    });
  });

  it("omits effort when executed model is unconfirmed", () => {
    expect(
      resolveSubagentModelAndEffort({
        executedModel: null,
        runModelSelection: {
          instanceId: ProviderInstanceId.make("codex"),
          model: "gpt-5.5",
          options: [{ id: "reasoningEffort", value: "high" }],
        },
        primaryProvider: CODEX_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toMatchObject({
      hasConfirmedModel: false,
      modelLabel: "Model unknown",
      effortLabel: null,
      effortProvenance: null,
      displayLabel: "Model unknown",
    });
  });

  it("uses runModelSelection from LeadSubagentEntry rather than stale mutable thread modelSelection", () => {
    const entry = makeEntry({
      providerInstanceId: ProviderInstanceId.make("codex"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-5.4",
        options: [{ id: "reasoningEffort", value: "xhigh" }],
      },
      latestRunModelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
        options: [{ id: "thought_level", value: "low" }],
      },
      latestExecutedModel: "gemini-4-neon",
    });

    expect(
      formatExecutedModelWithEffortLabel({
        executedModel: entry.executedModel,
        runModelSelection: entry.runModelSelection,
        primaryProvider: CODEX_PROVIDER,
        fallbackProviders: [CODEX_PROVIDER, ANTIGRAVITY_PROVIDER],
        unknownLabel: "Model unknown",
      }),
    ).toBe("Gemini 4 Neon · Low");

    const runlessEntry = makeEntry({
      providerInstanceId: ProviderInstanceId.make("antigravity"),
      modelSelection: {
        instanceId: ProviderInstanceId.make("antigravity"),
        model: "gemini-4-neon",
        options: [{ id: "thought_level", value: "high" }],
      },
      latestRunModelSelection: null,
      latestExecutedModel: "gemini-4-neon",
    });

    expect(
      formatExecutedModelWithEffortLabel({
        executedModel: runlessEntry.executedModel,
        runModelSelection: runlessEntry.runModelSelection,
        primaryProvider: ANTIGRAVITY_PROVIDER,
        unknownLabel: "Model unknown",
      }),
    ).toBe("Gemini 4 Neon");
  });
});

describe("resolveSubagentChildStatusKind", () => {
  it("prioritizes explicit approval and user_input attention states", () => {
    const requestTime = DateTime.makeUnsafe("2026-05-12T13:01:00.000Z");
    expect(
      resolveSubagentChildStatusKind(
        makeEntry(
          {
            status: "waiting",
            activeRunId: RunId.make("run-wait"),
            pendingRuntimeRequest: {
              id: RuntimeRequestId.make("req-approval"),
              kind: "command",
              createdAt: requestTime,
            },
          },
          "approval",
        ),
      ),
    ).toBe("approval");

    expect(
      resolveSubagentChildStatusKind(
        makeEntry(
          {
            status: "waiting",
            activeRunId: RunId.make("run-input"),
            pendingRuntimeRequest: {
              id: RuntimeRequestId.make("req-input"),
              kind: "user_input",
              createdAt: requestTime,
            },
          },
          "user_input",
        ),
      ),
    ).toBe("input");
  });

  it("maps active, completed, failed, cancelled, and idle subagent shells cleanly", () => {
    expect(
      resolveSubagentChildStatusKind(
        makeEntry({ status: "running", activeRunId: RunId.make("run-live") }),
      ),
    ).toBe("working");
    expect(resolveSubagentChildStatusKind(makeEntry({ status: "completed" }))).toBe("done");
    expect(resolveSubagentChildStatusKind(makeEntry({ status: "failed" }))).toBe("failed");
    expect(resolveSubagentChildStatusKind(makeEntry({ status: "cancelled" }))).toBe("stopped");
    expect(resolveSubagentChildStatusKind(makeEntry({ status: "idle", latestRunId: null }))).toBe(
      "idle",
    );
  });
});
