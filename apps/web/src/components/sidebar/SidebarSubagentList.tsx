import { useAtomMount, useAtomValue } from "@effect/atom-react";
import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import type { SideThreadOpenIntent } from "@t3tools/client-runtime/side-thread";
import { formatSubagentDisplayTitle } from "@t3tools/client-runtime/state/subagent-display";
import { resolveThreadListRowStatus } from "@t3tools/client-runtime/state/thread-status";
import {
  threadFamilyRead,
  type LeadSubagentEntry,
  type LeadSubagentKind,
} from "@t3tools/client-runtime/state/threads";
import type { ScopedThreadRef } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";
import { n, part, plural, T, useGT } from "gt-react";
import {
  BotIcon,
  ChevronRightIcon,
  CircleDashedIcon,
  CircleDotDashedIcon,
  UnplugIcon,
} from "lucide-react";
import {
  useId,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { useSideThreadTrigger } from "../../hooks/useSideThreadTrigger";
import { openSideThread } from "../../lib/sideChatPane";
import { resolveSubagentModelAndEffort } from "../../lib/subagentExecutedModel";
import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
import { environmentThreadShells, threadFamilies } from "../../state/threads";
import {
  CircleAlertFilledIcon,
  CircleCheckFilledIcon,
  CircleHelpFilledIcon,
  ShieldAlertFilledIcon,
  UserAlertFilledIcon,
  UserFilledIcon,
} from "../Icons";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import type { SidebarProviderEntry } from "./SidebarThreadRow";

const NOOP_FAMILY_MOUNT_ATOM = Atom.make(null).pipe(
  Atom.withLabel("sidebar-subagent-family-mount:idle"),
);

export type SubagentChildStatusKind =
  | "approval"
  | "input"
  | "action"
  | "request"
  | "preparing"
  | "working"
  | "waiting"
  | "limited"
  | "failed"
  | "connecting"
  | "reconnecting"
  | "offline"
  | "done"
  | "stopped"
  | "idle";

export function resolveSubagentChildStatusKind(
  entry: Pick<LeadSubagentEntry, "needsAttention" | "thread">,
): SubagentChildStatusKind {
  if (entry.needsAttention === "approval") return "approval";
  if (entry.needsAttention === "user_input") return "input";
  const rowStatus = resolveThreadListRowStatus(entry.thread);
  if (rowStatus !== "ready") return rowStatus;
  const sourceStatus = entry.thread.source.status;
  if (sourceStatus === "failed" || entry.thread.latestRun?.status === "failed") {
    return entry.thread.runtime?.lastErrorClass === "usage_limit" ? "limited" : "failed";
  }
  if (sourceStatus === "completed") return "done";
  if (sourceStatus === "cancelled" || sourceStatus === "interrupted") return "stopped";
  return "idle";
}

const SUBAGENT_STATUS_ICONS = {
  approval: ShieldAlertFilledIcon,
  input: CircleHelpFilledIcon,
  action: UserAlertFilledIcon,
  request: UserFilledIcon,
  preparing: CircleDashedIcon,
  working: CircleDashedIcon,
  waiting: CircleDotDashedIcon,
  limited: CircleAlertFilledIcon,
  failed: CircleAlertFilledIcon,
  connecting: UnplugIcon,
  reconnecting: UnplugIcon,
  offline: UnplugIcon,
  done: CircleCheckFilledIcon,
  stopped: CircleDotDashedIcon,
  idle: CircleDotDashedIcon,
} as const;

function resolveSubagentChildStatusPresentation(
  kind: SubagentChildStatusKind,
  gt: ReturnType<typeof useGT>,
): { readonly label: string; readonly className: string } {
  switch (kind) {
    case "approval":
      return {
        label: gt({ context: "subagent status: needs approval" })`Approval`,
        className: "text-warning-foreground",
      };
    case "input":
      return {
        label: gt({ context: "subagent status: needs user input" })`Input`,
        className: "text-warning-foreground",
      };
    case "action":
      return {
        label: gt({ context: "subagent status: needs user action" })`Needs you`,
        className: "text-warning-foreground",
      };
    case "request":
      return {
        label: gt({ context: "subagent status: guest request" })`Request`,
        className: "text-guest-foreground",
      };
    case "preparing":
      return {
        label: gt({ context: "subagent status" })`Setting up`,
        className: "text-info-foreground",
      };
    case "working":
      return {
        label: gt({ context: "subagent status" })`Working`,
        className: "text-info-foreground",
      };
    case "waiting":
      return {
        label: gt({ context: "subagent status" })`Waiting`,
        className: "text-muted-foreground",
      };
    case "limited":
      return {
        label: gt({ context: "subagent status: usage limited" })`Limited`,
        className: "text-warning-foreground",
      };
    case "failed":
      return {
        label: gt({ context: "subagent status" })`Failed`,
        className: "text-error-foreground",
      };
    case "connecting":
      return {
        label: gt`Connecting`,
        className: "text-muted-foreground",
      };
    case "reconnecting":
      return {
        label: gt`Reconnecting`,
        className: "text-muted-foreground",
      };
    case "offline":
      return {
        label: gt`Offline`,
        className: "text-muted-foreground",
      };
    case "done":
      return {
        label: gt({ context: "subagent status" })`Done`,
        className: "text-success-foreground",
      };
    case "stopped":
      return {
        label: gt({ context: "subagent status" })`Stopped`,
        className: "text-muted-foreground",
      };
    case "idle":
      return {
        label: gt({ context: "subagent status" })`Idle`,
        className: "text-muted-foreground",
      };
  }
}

function subagentKindLabel(kind: LeadSubagentKind, gt: ReturnType<typeof useGT>): string | null {
  if (kind === "delegated_remote") {
    return gt({ context: "subagent origin badge" })`Remote`;
  }
  if (kind === "provider_native") {
    return gt({ context: "subagent origin badge" })`Native`;
  }
  return null;
}

function subagentDepthClassName(depth: number): string | undefined {
  if (depth >= 3) return "ps-4";
  if (depth === 2) return "ps-2";
  return undefined;
}

function ExpandedFamilyFallback(props: { readonly leadRef: ScopedThreadRef }) {
  const familyReadState = threadFamilyRead(
    useAtomValue(threadFamilies.familyAtom(props.leadRef.environmentId, props.leadRef.threadId)),
  );
  return (
    <div className="px-2 py-1 text-2xs text-muted-foreground">
      {familyReadState === "pending" ? <T>Loading subagents…</T> : <T>No subagents available</T>}
    </div>
  );
}

function SidebarSubagentRow(props: {
  readonly entry: LeadSubagentEntry;
  readonly leadRef: ScopedThreadRef;
  readonly providerEntryByInstanceId: ReadonlyMap<string, SidebarProviderEntry>;
  readonly onOpenChild: (entry: LeadSubagentEntry, intent: SideThreadOpenIntent) => void;
}) {
  const gt = useGT();
  const trigger = useSideThreadTrigger();
  const { entry, leadRef, providerEntryByInstanceId, onOpenChild } = props;
  const statusKind = resolveSubagentChildStatusKind(entry);
  const status = resolveSubagentChildStatusPresentation(statusKind, gt);
  const StatusIcon = SUBAGENT_STATUS_ICONS[statusKind];
  const childTitle = formatSubagentDisplayTitle(entry.thread.title);
  const childProviderId =
    entry.runModelSelection?.instanceId ??
    entry.thread.runtime?.providerInstanceId ??
    entry.thread.modelSelection.instanceId;
  const primaryProvider = providerEntryByInstanceId.get(childProviderId) ?? null;
  const modelSummary = resolveSubagentModelAndEffort({
    executedModel: entry.executedModel,
    runModelSelection: entry.runModelSelection,
    primaryProvider,
    fallbackProviders: providerEntryByInstanceId.values(),
    unknownLabel: gt`Model unknown`,
  });
  const modelProvenanceLabel =
    modelSummary.hasConfirmedModel && modelSummary.effortLabel !== null
      ? gt`Executed model: ${{ model: modelSummary.modelLabel }} · Configured effort: ${{ effort: modelSummary.effortLabel }} (not provider-confirmed)`
      : modelSummary.hasConfirmedModel
        ? gt`Executed model: ${{ model: modelSummary.modelLabel }}`
        : gt`Model unknown`;
  const kindTag = subagentKindLabel(entry.kind, gt);
  const openHandlers = trigger((intent) => onOpenChild(entry, intent), {
    panel: entry.ref.environmentId === leadRef.environmentId,
  });

  return (
    <li className={cn("list-none", subagentDepthClassName(entry.depth))}>
      <button
        type="button"
        data-testid={`sidebar-subagent-row-${entry.ref.threadId}`}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => {
          event.stopPropagation();
          openHandlers.onMouseDown?.(event);
        }}
        onClick={(event) => {
          event.stopPropagation();
          openHandlers.onClick?.(event);
        }}
        onAuxClick={(event) => {
          event.stopPropagation();
          openHandlers.onAuxClick?.(event);
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          openHandlers.onKeyDown?.(event);
        }}
        onContextMenu={(event) => {
          event.stopPropagation();
          openHandlers.onContextMenu?.(event);
        }}
        className="flex w-full cursor-pointer flex-col gap-0.5 rounded-md px-2 py-1 text-left outline-none transition-colors hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            className="min-w-0 flex-1 truncate text-xs font-medium text-sidebar-foreground"
            dir={textDirection(childTitle)}
          >
            {childTitle}
          </span>
          <span
            data-testid={`sidebar-subagent-status-${entry.ref.threadId}`}
            className={cn(
              "inline-flex shrink-0 items-center gap-1 text-3xs font-medium",
              status.className,
            )}
          >
            <StatusIcon aria-hidden className="size-3 shrink-0" />
            {status.label}
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <SharedTooltipTrigger
            side="right"
            label={modelProvenanceLabel}
            render={
              <span
                data-testid={`sidebar-subagent-model-${entry.ref.threadId}`}
                aria-label={modelProvenanceLabel}
                className={cn(
                  "min-w-0 truncate text-3xs",
                  modelSummary.hasConfirmedModel ? "text-secondary-label" : "text-muted-foreground",
                )}
              />
            }
          >
            {modelSummary.displayLabel}
          </SharedTooltipTrigger>
          {kindTag !== null ? (
            <span className="shrink-0 rounded-sm bg-muted px-1 text-3xs text-muted-foreground">
              {kindTag}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
}

export interface SidebarSubagentListProps {
  readonly leadRef: ScopedThreadRef;
  readonly leadRunningSubagentCount: number;
  readonly leadHasPendingSubagentRequest: boolean;
  readonly isLeadRouteThread: boolean;
  readonly variant: "card" | "slim" | "folder" | "folder-multiline" | "outline";
  readonly providerEntryByInstanceId: ReadonlyMap<string, SidebarProviderEntry>;
  readonly onThreadActivate: (threadRef: ScopedThreadRef) => void;
}

export function SidebarSubagentList(props: SidebarSubagentListProps) {
  const gt = useGT();
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const {
    leadRef,
    leadRunningSubagentCount,
    leadHasPendingSubagentRequest,
    isLeadRouteThread,
    variant,
    providerEntryByInstanceId,
    onThreadActivate,
  } = props;

  const summary = useAtomValue(environmentThreadShells.leadSubagentSummaryAtom(leadRef));
  const hasSubagents =
    summary.totalCount > 0 || leadRunningSubagentCount > 0 || leadHasPendingSubagentRequest;

  useAtomMount(
    hasSubagents && expanded
      ? threadFamilies.mountAtom(leadRef.environmentId, leadRef.threadId, "sidebar-subagents")
      : NOOP_FAMILY_MOUNT_ATOM,
  );

  if (!hasSubagents) return null;

  const visibleCount = Math.max(summary.totalCount, leadRunningSubagentCount);
  const runningCount = Math.max(summary.runningCount, leadRunningSubagentCount);
  const countLabel =
    visibleCount > 0
      ? gt`${plural(
          { count: visibleCount },
          {
            one: part`${n} subagent`,
            other: part`${n} subagents`,
          },
        )}`
      : gt`Subagents`;

  const handleToggleClick = (event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setExpanded((current) => !current);
  };

  const handleStopPointer = (event: ReactPointerEvent) => {
    event.stopPropagation();
  };

  const handleOpenChild = (entry: LeadSubagentEntry, intent: SideThreadOpenIntent) => {
    const target = openSideThread({
      threadRef: entry.ref,
      panelRef: entry.ref.environmentId === leadRef.environmentId ? leadRef : null,
      intent,
      navigate: onThreadActivate,
    });
    if (target === "panel" && !isLeadRouteThread) {
      onThreadActivate(leadRef);
    }
  };

  const insetClassName =
    variant === "folder" || variant === "folder-multiline"
      ? "ps-9 pe-2"
      : variant === "outline"
        ? "ps-3 pe-2"
        : "px-2";

  return (
    <div
      data-testid={`sidebar-subagent-section-${leadRef.threadId}`}
      className={cn("mt-0.5 flex flex-col gap-0.5 pb-0.5", insetClassName)}
      onPointerDown={handleStopPointer}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        data-testid={`sidebar-subagent-toggle-${leadRef.threadId}`}
        onPointerDown={handleStopPointer}
        onDoubleClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
        onClick={handleToggleClick}
        className="flex min-h-6 w-full cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 text-left text-2xs text-secondary-label outline-none transition-colors hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <ChevronRightIcon
          aria-hidden
          className={cn("size-3 shrink-0 transition-transform", expanded && "rotate-90")}
        />
        <BotIcon aria-hidden className="size-3 shrink-0 text-icon-muted" />
        <span className="min-w-0 truncate tabular-nums">
          {countLabel}
          {runningCount > 0 && summary.attentionCount === 0 ? (
            <span className="text-info-foreground">
              {" · "}
              {gt`${{ count: runningCount }} running`}
            </span>
          ) : null}
        </span>
        {summary.attentionCount > 0 ? (
          <span
            data-testid={`sidebar-subagent-attention-${leadRef.threadId}`}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-sm bg-warning/12 px-1.5 py-0.5 text-3xs font-medium text-warning-foreground tabular-nums"
          >
            <ShieldAlertFilledIcon aria-hidden className="size-2.5 shrink-0" />
            {gt`${plural(
              { count: summary.attentionCount },
              {
                one: part`${n} needs attention`,
                other: part`${n} need attention`,
              },
            )}`}
          </span>
        ) : null}
      </button>
      {expanded ? (
        <div id={listId} data-testid={`sidebar-subagent-list-${leadRef.threadId}`} className="ps-2">
          {summary.children.length > 0 ? (
            <ul
              aria-label={gt`Subagents`}
              className="m-0 flex list-none flex-col gap-0.5 border-s border-sidebar-border/70 py-0.5 ps-2"
            >
              {summary.children.map((entry) => (
                <SidebarSubagentRow
                  key={scopedThreadKey(entry.ref)}
                  entry={entry}
                  leadRef={leadRef}
                  providerEntryByInstanceId={providerEntryByInstanceId}
                  onOpenChild={handleOpenChild}
                />
              ))}
            </ul>
          ) : (
            <ExpandedFamilyFallback leadRef={leadRef} />
          )}
        </div>
      ) : null}
    </div>
  );
}
