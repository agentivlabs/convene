import { ProviderDriverKind, ProviderInstanceId, type ServerProvider } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { render } from "../../../test/render";
import { SubagentTooltipContent } from "./SubagentTooltipContent";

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
        { id: "none", label: "None" },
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

const CODEX_PROVIDER: ServerProvider = {
  instanceId: ProviderInstanceId.make("codex"),
  driver: ProviderDriverKind.make("codex"),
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
  ],
  slashCommands: [],
  skills: [],
};

const ANTIGRAVITY_PROVIDER: ServerProvider = {
  instanceId: ProviderInstanceId.make("antigravity"),
  driver: ProviderDriverKind.make("antigravity"),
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
      capabilities: ANTIGRAVITY_REASONING_CAPABILITIES,
    },
  ],
  slashCommands: [],
  skills: [],
};

const PI_PROVIDER: ServerProvider = {
  instanceId: ProviderInstanceId.make("pi"),
  driver: ProviderDriverKind.make("pi"),
  enabled: true,
  installed: true,
  version: "1.0.0",
  status: "ready",
  auth: { status: "authenticated" },
  checkedAt: "2026-05-12T13:30:00.000Z",
  models: [{ slug: "gemma-4-31b", name: "Gemma 4 31B", isCustom: false, capabilities: null }],
  slashCommands: [],
  skills: [],
};

describe("SubagentTooltipContent executedModelOnly", () => {
  it("shows Model unknown and omits configured effort when executed model is unconfirmed", async () => {
    await using screen = await render(
      <SubagentTooltipContent
        title="Run web unit suite"
        model={null}
        executedModelOnly
        providerInstanceId={CODEX_PROVIDER.instanceId}
        origin="app_owned"
        modelSelection={{
          instanceId: CODEX_PROVIDER.instanceId,
          model: "gpt-5.4",
          options: [{ id: "reasoningEffort", value: "high" }],
        }}
        provider={CODEX_PROVIDER}
        providers={[CODEX_PROVIDER, ANTIGRAVITY_PROVIDER]}
        status="running"
      />,
    );

    await expect.element(screen.getByText("Model")).toBeVisible();
    await expect.element(screen.getByText("Model unknown")).toBeVisible();
    await expect.element(screen.getByText("GPT-5.4")).not.toBeInTheDocument();
    await expect
      .element(screen.getByTestId("subagent-tooltip-configured-effort"))
      .not.toBeInTheDocument();
  });

  it("omits configured effort when confirmed executed model differs from requested modelSelection", async () => {
    await using screen = await render(
      <SubagentTooltipContent
        title="Audit rollback SQL"
        model="gemini-4-neon"
        executedModelOnly
        providerInstanceId={CODEX_PROVIDER.instanceId}
        origin="app_owned"
        modelSelection={{
          instanceId: CODEX_PROVIDER.instanceId,
          model: "gpt-5.4",
          options: [{ id: "reasoningEffort", value: "high" }],
        }}
        provider={CODEX_PROVIDER}
        providers={[CODEX_PROVIDER, ANTIGRAVITY_PROVIDER]}
        status="waiting"
      />,
    );

    await expect.element(screen.getByText("Gemini 4 Neon")).toBeVisible();
    await expect.element(screen.getByText("GPT-5.4")).not.toBeInTheDocument();
    await expect
      .element(screen.getByTestId("subagent-tooltip-configured-effort"))
      .not.toBeInTheDocument();
  });

  it("shows Effort (configured) separately from Model when meaningful effort matches the confirmed model", async () => {
    await using screen = await render(
      <SubagentTooltipContent
        title="Audit rollback SQL"
        model="gemini-4-neon"
        executedModelOnly
        providerInstanceId={ANTIGRAVITY_PROVIDER.instanceId}
        origin="app_owned"
        modelSelection={{
          instanceId: ANTIGRAVITY_PROVIDER.instanceId,
          model: "gemini-4-neon",
          options: [{ id: "thought_level", value: "high" }],
        }}
        provider={ANTIGRAVITY_PROVIDER}
        providers={[CODEX_PROVIDER, ANTIGRAVITY_PROVIDER]}
        status="waiting"
      />,
    );

    await expect.element(screen.getByText("Model")).toBeVisible();
    await expect.element(screen.getByText("Gemini 4 Neon")).toBeVisible();
    const effortRow = screen.getByTestId("subagent-tooltip-configured-effort");
    await expect.element(effortRow).toBeVisible();
    await expect.element(effortRow).toHaveTextContent("Effort (configured)High");
  });

  it("omits Effort (configured) when effort is unsupported, omitted, non-meaningful, or only on mutable thread selection", async () => {
    await using unsupportedScreen = await render(
      <SubagentTooltipContent
        title="Summarize rollback notes"
        model="gemma-4-31b"
        executedModelOnly
        providerInstanceId={PI_PROVIDER.instanceId}
        origin="app_owned"
        modelSelection={{
          instanceId: PI_PROVIDER.instanceId,
          model: "gemma-4-31b",
          options: [{ id: "reasoningEffort", value: "high" }],
        }}
        provider={PI_PROVIDER}
        providers={[PI_PROVIDER]}
        status="completed"
      />,
    );
    await expect.element(unsupportedScreen.getByText("Gemma 4 31B")).toBeVisible();
    await expect
      .element(unsupportedScreen.getByTestId("subagent-tooltip-configured-effort"))
      .not.toBeInTheDocument();

    await using omittedScreen = await render(
      <SubagentTooltipContent
        title="Check index plan"
        model="gemini-4-neon"
        executedModelOnly
        providerInstanceId={ANTIGRAVITY_PROVIDER.instanceId}
        origin="app_owned"
        childThread={{
          branch: null,
          worktreePath: null,
          modelSelection: {
            instanceId: ANTIGRAVITY_PROVIDER.instanceId,
            model: "gemini-4-neon",
            options: [{ id: "thought_level", value: "xhigh" }],
          },
          latestRunModelSelection: null,
        }}
        provider={ANTIGRAVITY_PROVIDER}
        providers={[ANTIGRAVITY_PROVIDER]}
        status="completed"
      />,
    );
    await expect.element(omittedScreen.getByText("Gemini 4 Neon")).toBeVisible();
    await expect
      .element(omittedScreen.getByTestId("subagent-tooltip-configured-effort"))
      .not.toBeInTheDocument();

    await using nonMeaningfulScreen = await render(
      <SubagentTooltipContent
        title="Default reasoning run"
        model="gpt-5.4"
        executedModelOnly
        providerInstanceId={CODEX_PROVIDER.instanceId}
        origin="app_owned"
        modelSelection={{
          instanceId: CODEX_PROVIDER.instanceId,
          model: "gpt-5.4",
          options: [{ id: "reasoningEffort", value: "default" }],
        }}
        provider={CODEX_PROVIDER}
        providers={[CODEX_PROVIDER]}
        status="completed"
      />,
    );
    await expect.element(nonMeaningfulScreen.getByText("GPT-5.4")).toBeVisible();
    await expect
      .element(nonMeaningfulScreen.getByTestId("subagent-tooltip-configured-effort"))
      .not.toBeInTheDocument();
  });
});
