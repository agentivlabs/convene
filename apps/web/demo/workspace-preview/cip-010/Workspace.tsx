import { useLocation, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Download,
  FileSpreadsheet,
  Folders,
  History,
  Layers,
  ListChecks,
  MessageSquare,
  Network,
  NotebookPen,
  RotateCcw,
  Workflow,
} from "lucide-react";

import { WorkspacePageHeader } from "../../../src/components/WorkspacePageHeader";
import { Badge } from "../../../src/components/ui/badge";
import { Button } from "../../../src/components/ui/button";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/ui/select";
import { SidebarInset } from "../../../src/components/ui/sidebar";
import { Textarea } from "../../../src/components/ui/textarea";
import { OFFLINE_ENVIRONMENT_ID } from "../offlineDataset";
import { startReview } from "../offlineEnvironment";
import { runs } from "./fixtures";
import {
  assets,
  draftText,
  followUp,
  inventorySources,
  library,
  periods,
  review,
  type Period,
  type Scope,
} from "./review";

type Run = (typeof runs)[number];

function Page({ children, thread }: { children: ReactNode; thread?: string }) {
  const navigate = useNavigate();
  return (
    <SidebarInset role="main" className="min-w-0 overflow-hidden">
      <WorkspacePageHeader className="border-b border-border/75">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Folders className="size-4 shrink-0 text-muted-foreground" />
          <span className="hidden text-muted-foreground sm:inline">Workspaces</span>
          <ChevronRight className="hidden size-3 shrink-0 text-zinc-400 sm:block" />
          <button
            type="button"
            className="min-w-0 cursor-pointer truncate font-medium hover:underline"
            onClick={() => void navigate({ to: "/" })}
          >
            CIP-010 Baseline Management
          </button>
          {thread && (
            <>
              <ChevronRight className="hidden size-3 text-zinc-400 lg:block" />
              <span className="hidden truncate text-muted-foreground lg:block">{thread}</span>
            </>
          )}
        </div>
      </WorkspacePageHeader>
      <div className="scrollbar-gutter-both min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1056px] px-5 py-7 sm:px-9 sm:py-10 lg:px-12">{children}</div>
      </div>
    </SidebarInset>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: T;
  options: readonly T[];
  set: (value: T) => void;
}) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="text-[13px] font-medium">{label}</div>
      <Select
        value={value}
        onValueChange={(item) => {
          if (item) set(item);
        }}
      >
        <SelectTrigger aria-label={label} size="lg">
          <SelectValue />
        </SelectTrigger>
        <SelectPopup>
          {options.map((item) => (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </div>
  );
}

function Library() {
  return (
    <section aria-label="Justification library">
      <h2 className="text-lg font-semibold">Predefined justifications</h2>
      <p className="mt-1 mb-5 text-sm leading-6 text-muted-foreground">
        Library JL-05 · A reason applies only when the asset role, protocol, port and service all
        match.
      </p>
      <div
        role="table"
        aria-label="Saved justifications"
        className="divide-y divide-border overflow-hidden rounded-xl border bg-card"
      >
        <div
          role="row"
          className="max-lg:sr-only lg:grid-cols-[4rem_6rem_9rem_1fr] gap-5 bg-zinc-50 px-5 py-3 text-[13px] font-medium text-zinc-600 lg:grid"
        >
          <span role="columnheader">ID</span>
          <span role="columnheader">Asset role</span>
          <span role="columnheader">Service</span>
          <span role="columnheader">Operational need</span>
        </div>
        {library.map((entry) => (
          <div
            role="row"
            key={entry.id}
            className="grid items-start gap-2 px-5 py-4 text-sm lg:grid-cols-[4rem_6rem_9rem_1fr] lg:gap-5"
          >
            <span role="cell" className="font-mono text-[13px] font-medium text-indigo-700">
              {entry.id}
            </span>
            <span role="cell" className="font-medium">
              {entry.role}
            </span>
            <span role="cell" className="flex gap-2 lg:flex-col lg:gap-0.5">
              <span>{entry.service}</span>
              <span className="text-muted-foreground">
                {entry.protocol} {entry.port}
              </span>
            </span>
            <span role="cell" className="leading-[1.55] text-zinc-700">
              {entry.reason}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">
        A matching entry suggests a reason for review. The asset owner still confirms the need.
      </p>
    </section>
  );
}

export function Workspace() {
  const navigate = useNavigate();
  const showLibrary = useLocation({ select: (location) => location.hash === "library" });
  function setShowLibrary(show: boolean) {
    void navigate({ to: "/", hash: show ? "library" : "" });
  }
  const [period, setPeriod] = useState<Period>(periods[0]);
  const [scope, setScope] = useState<Scope>("All assets");
  const summary = review(period, scope);
  function open(threadId: string) {
    void navigate({
      to: "/$environmentId/$threadId",
      params: { environmentId: OFFLINE_ENVIRONMENT_ID, threadId },
    });
  }
  return (
    <Page>
      <div className="mb-6 flex items-center gap-4">
        <div className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 sm:flex">
          <Layers className="size-6" />
        </div>
        <div>
          <h1 className="text-[25px] leading-tight font-semibold tracking-tight sm:text-[28px]">
            NERC CIP-010 Baseline Management
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Building2 className="size-3.5" />
            North River Control Center
          </p>
        </div>
      </div>
      <nav aria-label="Workspace sections" className="mb-6 flex gap-5 border-b sm:gap-7">
        {(
          [
            ["Workflows", Workflow, false],
            ["Justification library", BookOpen, true],
          ] as const
        ).map(([name, Icon, show]) => (
          <button
            type="button"
            key={name}
            aria-pressed={showLibrary === show}
            className="-mb-px flex cursor-pointer items-center gap-2 border-b-2 border-transparent pb-3 text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:border-indigo-600 aria-pressed:text-indigo-700"
            onClick={() => setShowLibrary(show)}
          >
            <Icon className="hidden size-4 sm:block" />
            {name}
          </button>
        ))}
      </nav>
      {showLibrary ? (
        <Library />
      ) : (
        <>
          <section
            aria-labelledby="workflow"
            className="overflow-hidden rounded-xl border bg-card shadow-xs"
          >
            <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="hidden shrink-0 rounded-lg bg-indigo-50 p-2.5 text-indigo-700 sm:block">
                  <Network className="size-5" />
                </div>
                <div>
                  <h2 id="workflow" className="text-[19px] leading-6 font-semibold tracking-tight">
                    Ports &amp; services justifications
                  </h2>
                  <p className="mt-1.5 max-w-[68ch] text-sm leading-[1.6] text-zinc-600">
                    Compare observed ports with the approved baseline. Reuse reasons by asset role
                    and flag new services or missing justifications.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Choice label="Review period" value={period} set={setPeriod} options={periods} />
                <Choice
                  label="Asset scope"
                  value={scope}
                  set={setScope}
                  options={["All assets", "NR-GW-01", "NR-HIS-01"] as const}
                />
              </div>
              <div className="grid gap-3 text-sm lg:grid-cols-3">
                <div className="flex items-center gap-2">
                  <ListChecks className="size-4 text-zinc-500" />
                  Baseline BL-104
                </div>
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="size-4 text-zinc-500" />
                  {summary.rows.length} observed services
                </div>
                <button
                  type="button"
                  className="flex cursor-pointer items-center gap-2 text-indigo-700 hover:underline"
                  onClick={() => setShowLibrary(true)}
                >
                  <BookOpen className="size-4" />
                  {library.length} saved justifications <ChevronRight className="size-3" />
                </button>
              </div>
            </div>
            <div className="flex flex-col-reverse flex-wrap items-stretch justify-between gap-3 border-t bg-zinc-50/80 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
              <p className="flex items-center gap-2 text-[13px] text-zinc-600">
                <MessageSquare className="size-4 shrink-0" />
                Each run opens a new thread in this workspace.
              </p>
              <Button size="lg" onClick={() => open(startReview(period, scope))}>
                Run workflow <ArrowRight />
              </Button>
            </div>
          </section>
          <section className="mt-8" aria-label="Run history">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
              <History className="size-4 text-zinc-500" />
              Previous runs
            </h2>
            <div className="divide-y divide-border border-y">
              {runs.map(({ spec, result }) => (
                <button
                  type="button"
                  key={spec.id}
                  onClick={() => open(spec.id)}
                  className="grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-2 px-1 py-4 text-left text-sm hover:bg-zinc-50 sm:grid-cols-[1.5fr_1fr_1fr_auto]"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
                    {spec.title}
                  </span>
                  <span className="hidden text-zinc-600 sm:block">
                    {result.scope === "All assets"
                      ? Object.keys(assets).length + " assets"
                      : assets[result.scope]}
                  </span>
                  <span className="flex items-center gap-1.5 text-[13px] text-zinc-700">
                    {result.open.length ? (
                      <CircleAlert className="size-4 text-amber-700" />
                    ) : (
                      <CircleCheck className="size-4 text-teal-700" />
                    )}
                    {result.open.length
                      ? result.open.length + " to review"
                      : result.matched + " matched"}
                  </span>
                  <ChevronRight className="hidden size-4 text-zinc-400 sm:block" />
                </button>
              ))}
            </div>
          </section>
          <p className="mt-6 text-[13px] text-muted-foreground">
            Baseline ports · CIP-010-4 R1.1.4 <span className="mx-2">/</span> Operational need ·
            CIP-007-6 R1.1
          </p>
        </>
      )}
    </Page>
  );
}

function exportDraft(run: Run, note: string) {
  const link = document.createElement("a");
  link.href = "data:text/markdown;charset=utf-8," + encodeURIComponent(draftText(run.result, note));
  link.download = "CIP-010-" + run.result.period.replace(" ", "-") + "-" + run.spec.id + ".md";
  link.click();
}

export function RunThread({
  run,
  savedNote,
  onSave,
}: {
  run: Run;
  savedNote: string;
  onSave: (note: string) => void;
}) {
  const navigate = useNavigate();
  const { result } = run;
  const [note, setNote] = useState(savedNote);
  const [editing, setEditing] = useState(false);
  return (
    <Page thread={run.spec.title}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-medium text-indigo-700">
            <Workflow className="size-4" /> Workflow run
            <Badge variant="secondary">Draft</Badge>
          </div>
          <h1 className="mt-2 text-[25px] leading-tight font-semibold tracking-tight sm:text-[28px]">
            Ports &amp; services justifications
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {result.period} · North River Control Center · {result.scope}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={editing}
            onClick={() =>
              void navigate({
                to: "/$environmentId/$threadId",
                params: {
                  environmentId: OFFLINE_ENVIRONMENT_ID,
                  threadId: startReview(result.period, result.scope),
                },
              })
            }
          >
            <RotateCcw className="hidden min-[360px]:block" /> Run again
          </Button>
          <Button onClick={() => exportDraft(run, savedNote)} disabled={editing}>
            <Download className="hidden min-[360px]:block" /> Export draft
          </Button>
        </div>
      </div>
      <div className="mt-7 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
        <span className="flex items-center gap-2">
          <Network className="size-4 text-zinc-500" />
          {result.rows.length} services
        </span>
        <span className="flex items-center gap-2 text-teal-800">
          <CircleCheck className="size-4" />
          {result.matched} matched
        </span>
        {result.open.length > 0 && (
          <span className="flex items-center gap-2 text-amber-800">
            <CircleAlert className="size-4" />
            {result.open.length} to review
          </span>
        )}
      </div>
      <div
        role="table"
        aria-label="Service review"
        className="divide-y divide-border overflow-hidden rounded-xl border bg-card"
      >
        <div
          role="row"
          className="max-lg:sr-only lg:grid-cols-[8rem_8rem_6rem_1fr] gap-4 bg-zinc-50 px-5 py-3 text-[13px] font-medium text-zinc-600 lg:grid"
        >
          <span role="columnheader">Asset</span>
          <span role="columnheader">Service</span>
          <span role="columnheader">Baseline</span>
          <span role="columnheader">Predefined justification</span>
        </div>
        {result.rows.map((row) => (
          <div
            role="row"
            key={[row.asset, row.protocol, row.port, row.service].join("-")}
            className="grid grid-cols-2 items-start gap-3 px-5 py-3.5 text-sm lg:grid-cols-[8rem_8rem_6rem_1fr] lg:gap-4"
          >
            <div role="cell" className="font-medium">
              {row.asset}
              <p className="mt-0.5 text-[13px] font-normal text-muted-foreground">
                {assets[row.asset]}
              </p>
            </div>
            <div role="cell">
              {row.service}
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {row.protocol} {row.port}
              </p>
            </div>
            <div role="cell" className="col-span-2 text-[13px] lg:col-span-1">
              {row.inBaseline ? (
                <span className="flex items-center gap-1 text-teal-800">
                  <Check className="size-4" />
                  Listed<span className="lg:hidden"> in baseline</span>
                </span>
              ) : (
                <Badge variant="warning" size="lg">
                  New port
                </Badge>
              )}
            </div>
            <div role="cell" className="col-span-2 leading-[1.5] text-zinc-700 lg:col-span-1">
              {row.justification ? (
                <>
                  <span className="mr-1 font-mono text-[13px] font-medium text-indigo-700">
                    {row.justification.id}
                  </span>{" "}
                  {row.justification.reason}
                </>
              ) : (
                <span className="font-medium text-amber-800">No match for this asset role</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {result.open.map((row) => (
        <div
          key={[row.asset, row.protocol, row.port, row.service].join("-")}
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm text-amber-950"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <h2 className="font-semibold">
              Confirm why {row.asset} needs {row.protocol} {row.port}
            </h2>
            <p className="mt-1 leading-5">{followUp(row)}</p>
          </div>
        </div>
      ))}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-zinc-600">
        <span>BL-104 · {inventorySources(result)} · Library JL-05</span>
        {!editing && (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <NotebookPen />
            {savedNote ? "Edit note" : "Add review note"}
          </Button>
        )}
      </div>
      {editing ? (
        <div className="mt-3 space-y-2">
          <Textarea
            rows={3}
            autoFocus
            maxLength={1200}
            aria-label="Review note"
            placeholder="Add a fictional follow-up for this run"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setNote(savedNote);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                onSave(note.trim());
                setEditing(false);
              }}
            >
              Save note
            </Button>
          </div>
        </div>
      ) : (
        savedNote && (
          <p className="mt-2 rounded-lg bg-zinc-100 p-3 text-sm whitespace-pre-wrap wrap-anywhere">
            {savedNote}
          </p>
        )
      )}
      <p className="mt-3 text-[13px] text-muted-foreground">
        For human review. This draft does not authorize changes or update the baseline.
      </p>
    </Page>
  );
}
