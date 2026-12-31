/// <reference types="vite-plus/client" />

import { ProjectId, type OrchestrationProjectShell } from "@t3tools/contracts";
import type { SampleThreadSpec } from "../offlineDataset";
import { draftText, review, type Period, type Scope } from "./review";

export const isCipDemo = import.meta.env.MODE === "cip-010";
export const isCurrentLayout =
  isCipDemo && new URLSearchParams(window.location.search).get("layout") === "current";
export const isWorkspaceLayout = isCipDemo && !isCurrentLayout;
const now = Date.now();
const daysAgo = (days: number) => new Date(now - days * 86_400_000).toISOString();
export const baselineId = ProjectId.make("workspace-baseline");

const workspaces = [
  [baselineId, "CIP-010 Baseline Management", "BM", "indigo"],
  ["workspace-patch", "CIP-007 Patch Management", "PM", "teal"],
  ["workspace-access", "CIP-004 Access Reviews", "AR", "blue"],
  ["workspace-recovery", "CIP-009 Recovery Planning", "RP", "orange"],
] as const;

export const projects: OrchestrationProjectShell[] = workspaces.map(([id, title, text, color]) => ({
  id: ProjectId.make(id),
  title,
  workspaceRoot: `/North River/${title}`,
  repositoryIdentity: null,
  defaultModelSelection: null,
  projectIcon: { kind: "monogram", text, color },
  scripts: [],
  createdAt: daysAgo(120),
  updatedAt: daysAgo(0),
}));

function thread(
  id: string,
  projectId: string,
  title: string,
  updatedAt: string,
  request: string,
  reply: string,
): SampleThreadSpec {
  return {
    id,
    projectId,
    title,
    updatedAt,
    lastVisitedAt: updatedAt,
    branch: null,
    status: "completed",
    messages: [
      { id: id + "-request", role: "user", text: request, timestamp: updatedAt },
      { id: id + "-reply", role: "assistant", text: reply, timestamp: updatedAt },
    ],
  };
}

export function runReview(
  period: Period,
  scope: Scope,
  sequence: number,
  updatedAt: string,
  attempt = 1,
) {
  const result = review(period, scope);
  const month = period.replace(/^(...)[a-z]+/u, "$1");
  const label = scope === "All assets" ? "Ports & services" : scope;
  const title = `${month} · ${label}${attempt > 1 ? ` (${attempt})` : ""}`;
  const spec = thread(
    `baseline-run-${sequence}`,
    baselineId,
    title,
    updatedAt,
    `Compare the ${period} port inventory at North River (${scope}) with baseline BL-104. Use the saved service justifications for each asset role and flag anything that needs review.`,
    draftText(result, ""),
  );
  return { result, spec };
}

export const runs = [
  runReview("November 2026", "All assets", 2, daysAgo(30)),
  runReview("October 2026", "All assets", 1, daysAgo(61)),
];

export const sampleThreads = [
  ...runs.map((run) => run.spec),
  thread(
    "patch-dec",
    "workspace-patch",
    "Dec 2026 · Patch evaluation",
    daysAgo(8),
    "What still needs a decision in the December patch review?",
    "The team recorded evaluations for nine of ten notices. The gateway owner still needs to confirm whether **PN-110** applies to the firmware in service.",
  ),
  thread(
    "access-q4",
    "workspace-access",
    "Q4 2026 · Access verification",
    daysAgo(11),
    "Compare the December access roster to the manager attestations.",
    "I found 17 matching records. **AR-208** still needs the supervisor’s attestation. I left it open for the access coordinator.",
  ),
  thread(
    "patch-nov",
    "workspace-patch",
    "Nov 2026 · Patch evaluation",
    daysAgo(39),
    "Summarize the November patch review.",
    "The review log links each of the six applicable notices to an installation record. The reviewer can check the supporting work orders in **PM-116**.",
  ),
  thread(
    "dr-plan",
    "workspace-recovery",
    "Recovery exercise · North River",
    daysAgo(23),
    "List the evidence from the North River recovery exercise.",
    "The exercise log **RE-12** includes the timeline, participant roster and operator sign-off. The follow-up owner is still missing for action 3.",
  ),
  thread(
    "access-q3",
    "workspace-access",
    "Q3 2026 · Access verification",
    daysAgo(94),
    "Which access records need another look?",
    "All 16 entries in the September roster have a corresponding attestation. The access coordinator recorded the review in **AR-193**.",
  ),
  thread(
    "dr-log",
    "workspace-recovery",
    "Backup restore test · East Yard",
    daysAgo(58),
    "Summarize the latest restore exercise at East Yard.",
    "The exercise record **RE-10** identifies the backup and lists operator checks. The recovery lead will review the restore time.",
  ),
];
