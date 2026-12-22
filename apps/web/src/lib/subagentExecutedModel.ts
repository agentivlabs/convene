import {
  formatSubagentEffort,
  REASONING_EFFORT_OPTION_IDS,
} from "@t3tools/client-runtime/state/thread-execution";
import type {
  ModelSelection,
  ProviderDriverKind,
  ProviderInstanceId,
  ServerProviderModel,
} from "@t3tools/contracts";
import { formatModelSlugName, resolveSelectableModel } from "@t3tools/shared/model";

import { getDisplayModelName } from "../components/chat/providerIconUtils";

export interface ExecutedModelCatalogProvider {
  readonly instanceId?: ProviderInstanceId | string | undefined;
  readonly driver?: ProviderDriverKind | undefined;
  readonly driverKind?: ProviderDriverKind | undefined;
  readonly models: ReadonlyArray<ServerProviderModel>;
}

export type SubagentEffortProvenance = "configured";

export interface ResolveSubagentModelAndEffortInput {
  readonly executedModel: string | null | undefined;
  readonly runModelSelection?: ModelSelection | null | undefined;
  readonly primaryProvider?: ExecutedModelCatalogProvider | null | undefined;
  readonly fallbackProviders?: Iterable<ExecutedModelCatalogProvider> | undefined;
  readonly unknownLabel: string;
}

export interface ResolvedSubagentModelAndEffort {
  readonly hasConfirmedModel: boolean;
  readonly modelSlug: string | null;
  readonly modelLabel: string;
  readonly effortLabel: string | null;
  readonly effortProvenance: SubagentEffortProvenance | null;
  readonly displayLabel: string;
}

const NON_MEANINGFUL_EFFORT_VALUES = new Set([
  "",
  "default",
  "t3:default",
  "auto",
  "none",
  "off",
  "unknown",
]);

function normalizeEffortLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (NON_MEANINGFUL_EFFORT_VALUES.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

function getProviderDriver(
  provider: ExecutedModelCatalogProvider | null | undefined,
): ProviderDriverKind | null {
  return provider?.driverKind ?? provider?.driver ?? null;
}

function findCatalogModel(
  modelSlug: string,
  provider: ExecutedModelCatalogProvider,
): ServerProviderModel | null {
  const driverKind = getProviderDriver(provider);
  if (driverKind === null) return null;
  const resolved = resolveSelectableModel(driverKind, modelSlug, provider.models);
  if (resolved === null) return null;
  return provider.models.find((candidate) => candidate.slug === resolved) ?? null;
}

function collectCandidateProviders(
  primaryProvider: ExecutedModelCatalogProvider | null | undefined,
  fallbackProviders: Iterable<ExecutedModelCatalogProvider> | undefined,
): ReadonlyArray<ExecutedModelCatalogProvider> {
  const providers: Array<ExecutedModelCatalogProvider> = [];
  if (primaryProvider) {
    providers.push(primaryProvider);
  }
  if (fallbackProviders) {
    for (const provider of fallbackProviders) {
      if (provider !== primaryProvider) {
        providers.push(provider);
      }
    }
  }
  return providers;
}

function sanitizeRunModelSelection(
  selection: ModelSelection,
  models: ReadonlyArray<ServerProviderModel>,
  modelSlug: string,
): ModelSelection {
  if (!selection.options || selection.options.length === 0) {
    return selection;
  }
  const descriptors =
    models.find((candidate) => candidate.slug === modelSlug)?.capabilities?.optionDescriptors ?? [];
  const reasoningOptionIds = new Set<string>(REASONING_EFFORT_OPTION_IDS);
  for (const descriptor of descriptors) {
    if (descriptor.type === "select" && descriptor.role === "reasoning") {
      reasoningOptionIds.add(descriptor.id);
    }
  }
  const filtered = selection.options.filter((option) => {
    if (!reasoningOptionIds.has(option.id) || typeof option.value !== "string") {
      return true;
    }
    return !NON_MEANINGFUL_EFFORT_VALUES.has(option.value.trim().toLowerCase());
  });
  return filtered.length === selection.options.length
    ? selection
    : { ...selection, options: filtered };
}

/**
 * Resolves a confirmed executed model label alongside optional configured reasoning effort for
 * that run. Effort is omitted whenever the executed model is unconfirmed, unsupported, unspecified,
 * non-meaningful, or does not match `runModelSelection`.
 */
export function resolveSubagentModelAndEffort(
  input: ResolveSubagentModelAndEffortInput,
): ResolvedSubagentModelAndEffort {
  const trimmed = input.executedModel?.trim();
  if (!trimmed) {
    return {
      hasConfirmedModel: false,
      modelSlug: null,
      modelLabel: input.unknownLabel,
      effortLabel: null,
      effortProvenance: null,
      displayLabel: input.unknownLabel,
    };
  }

  const candidateProviders = collectCandidateProviders(
    input.primaryProvider,
    input.fallbackProviders,
  );
  const runProvider = input.runModelSelection
    ? (candidateProviders.find(
        (provider) =>
          provider.instanceId !== undefined &&
          provider.instanceId === input.runModelSelection?.instanceId,
      ) ?? null)
    : null;

  let matchedModel: ServerProviderModel | null = null;
  let matchedProvider: ExecutedModelCatalogProvider | null = null;
  const searchOrder = runProvider
    ? [runProvider, ...candidateProviders.filter((provider) => provider !== runProvider)]
    : candidateProviders;
  for (const provider of searchOrder) {
    const candidate = findCatalogModel(trimmed, provider);
    if (candidate) {
      matchedModel = candidate;
      matchedProvider = provider;
      break;
    }
  }

  const modelSlug = matchedModel?.slug ?? trimmed;
  const modelLabel = matchedModel
    ? getDisplayModelName(matchedModel)
    : formatModelSlugName(trimmed);

  let effortLabel: string | null = null;
  if (input.runModelSelection) {
    const effortProvider =
      runProvider ??
      (matchedProvider &&
      (matchedProvider.instanceId === undefined ||
        matchedProvider.instanceId === input.runModelSelection.instanceId)
        ? matchedProvider
        : input.primaryProvider &&
            (input.primaryProvider.instanceId === undefined ||
              input.primaryProvider.instanceId === input.runModelSelection.instanceId)
          ? input.primaryProvider
          : null);
    const effortDriver = getProviderDriver(effortProvider);
    if (effortProvider && effortDriver !== null) {
      const sanitizedSelection = sanitizeRunModelSelection(
        input.runModelSelection,
        effortProvider.models,
        modelSlug,
      );
      effortLabel = normalizeEffortLabel(
        formatSubagentEffort({
          modelSlug,
          modelSelection: sanitizedSelection,
          provider: {
            driver: effortDriver,
            models: effortProvider.models,
          },
        }),
      );
    }
  }

  return {
    hasConfirmedModel: true,
    modelSlug,
    modelLabel,
    effortLabel,
    effortProvenance: effortLabel === null ? null : "configured",
    displayLabel: effortLabel === null ? modelLabel : `${modelLabel} · ${effortLabel}`,
  };
}

export function formatExecutedModelWithEffortLabel(
  input: ResolveSubagentModelAndEffortInput,
): string {
  return resolveSubagentModelAndEffort(input).displayLabel;
}

/**
 * Formats a confirmed executed model slug using full catalog display names or slug formatting.
 * Never falls back to requested `modelSelection.model`; returns `unknownLabel` when unconfirmed.
 */
export function formatExecutedModelLabel(input: {
  readonly executedModel: string | null | undefined;
  readonly primaryProvider?: ExecutedModelCatalogProvider | null | undefined;
  readonly fallbackProviders?: Iterable<ExecutedModelCatalogProvider> | undefined;
  readonly unknownLabel: string;
}): string {
  return resolveSubagentModelAndEffort(input).modelLabel;
}
