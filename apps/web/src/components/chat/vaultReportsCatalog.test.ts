import { describe, expect, it } from "vite-plus/test";

import {
  VAULT_REPORTS,
  VAULT_REPORT_COUNT_BY_GROUP,
  VAULT_REPORT_GROUPS,
  VAULT_REPORT_TEMPLATE_BASE_PATH,
  buildVaultReportPrompt,
  filterVaultReports,
  isReportsComposerCommand,
} from "./vaultReportsCatalog";

const INTERNAL_AGENT_NAMES = [
  "avery",
  "jordan",
  "allison",
  "london",
  "vera",
  "charta",
  "morgan",
  "larry",
  "felix",
];

describe("vaultReportsCatalog", () => {
  it("defines all 37 NERC CIP Vault report choices across the 5 groups (13, 7, 6, 5, 6)", () => {
    expect(VAULT_REPORT_GROUPS).toHaveLength(5);
    expect(VAULT_REPORTS).toHaveLength(37);
    expect(VAULT_REPORT_GROUPS.map((group) => VAULT_REPORT_COUNT_BY_GROUP[group.id])).toEqual([
      13, 7, 6, 5, 6,
    ]);
    expect(
      VAULT_REPORT_GROUPS.map(
        (group) => VAULT_REPORTS.filter((report) => report.groupId === group.id).length,
      ),
    ).toEqual([13, 7, 6, 5, 6]);
  });

  it("keeps every report id and template anchor unique and properly linked", () => {
    const ids = new Set(VAULT_REPORTS.map((report) => report.id));
    const paths = new Set(VAULT_REPORTS.map((report) => report.templatePath));
    expect(ids.size).toBe(37);
    expect(paths.size).toBe(37);

    for (const report of VAULT_REPORTS) {
      expect(report.templateAnchor).toBe(report.id);
      expect(report.templatePath).toBe(
        `${VAULT_REPORT_TEMPLATE_BASE_PATH}/${report.templateFile}#${report.id}`,
      );
    }

    expect(
      VAULT_REPORTS.filter((report) => report.groupId === "common").map((report) => report.id),
    ).toEqual([
      "status",
      "evidence",
      "gaps",
      "exceptions",
      "deadlines",
      "ownership",
      "changes",
      "audit",
      "sample",
      "rsaw",
      "remediation",
      "summary",
      "reconcile",
    ]);
    expect(
      VAULT_REPORTS.filter((report) => report.groupId === "cip-007-r2").map((report) => report.id),
    ).toEqual([
      "patch-sources",
      "patch-evaluations",
      "patch-applicability",
      "patch-installations",
      "mitigation-plans",
      "extensions",
      "patch-reconciliation",
    ]);
    expect(
      VAULT_REPORTS.filter((report) => report.groupId === "cip-004-r4").map((report) => report.id),
    ).toEqual([
      "authorized-users",
      "access-reconciliation",
      "quarterly-review",
      "privilege-review",
      "orphaned-access",
      "excessive-access",
    ]);
    expect(
      VAULT_REPORTS.filter((report) => report.groupId === "cip-005-r1").map((report) => report.id),
    ).toEqual([
      "perimeters",
      "access-points",
      "firewall-rules",
      "rule-justification",
      "firewall-reconciliation",
    ]);
    expect(
      VAULT_REPORTS.filter((report) => report.groupId === "cip-010-r1").map((report) => report.id),
    ).toEqual([
      "baselines",
      "deviations",
      "change-approvals",
      "baseline-updates",
      "control-verification",
      "change-reconciliation",
    ]);
  });

  it("filters across title, slug, group title, requirement code, and description", () => {
    expect(filterVaultReports("", "all")).toHaveLength(37);
    expect(filterVaultReports("", "cip-007-r2")).toHaveLength(7);

    const patchMatches = filterVaultReports("patch", "all");
    expect(patchMatches.map((report) => report.id)).toEqual([
      "patch-sources",
      "patch-evaluations",
      "patch-applicability",
      "patch-installations",
      "mitigation-plans",
      "extensions",
      "patch-reconciliation",
    ]);

    expect(filterVaultReports("cip-005", "all").map((report) => report.id)).toEqual([
      "perimeters",
      "access-points",
      "firewall-rules",
      "rule-justification",
      "firewall-reconciliation",
    ]);
    expect(filterVaultReports("35-day", "all").map((report) => report.id)).toEqual([
      "patch-evaluations",
    ]);
    expect(filterVaultReports("/orphaned-access", "all").map((report) => report.id)).toEqual([
      "orphaned-access",
    ]);
    expect(filterVaultReports("reconciliation", "cip-010-r1").map((report) => report.id)).toEqual([
      "change-reconciliation",
    ]);
    expect(filterVaultReports("nonexistent-report-xyz", "all")).toEqual([]);
  });

  it("builds an editable plain-language prompt with template reference and human-review guardrail", () => {
    const patchReconciliation = VAULT_REPORTS.find(
      (report) => report.id === "patch-reconciliation",
    );
    expect(patchReconciliation).toBeDefined();

    const prompt = buildVaultReportPrompt(patchReconciliation!);
    expect(prompt).toContain("CIP-007 R2 Patch reconciliation report");
    expect(prompt).toContain(
      "06 AI Team/AI Team Knowledge/Templates/Utility/Reports/Requirement-Library/CIP-007-R2.md#patch-reconciliation",
    );
    expect(prompt).toContain("[facility and asset scope]");
    expect(prompt).toContain("[reporting period and cutoff]");
    expect(prompt).toContain(
      "Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.",
    );
  });

  it("contains zero internal agent names across catalog fields and generated prompts", () => {
    const serialized = [
      ...VAULT_REPORT_GROUPS.map((group) => JSON.stringify(group)),
      ...VAULT_REPORTS.map(
        (report) => `${JSON.stringify(report)} ${buildVaultReportPrompt(report)}`,
      ),
    ]
      .join("\n")
      .toLowerCase();

    for (const name of INTERNAL_AGENT_NAMES) {
      expect(serialized).not.toMatch(new RegExp(`\\b${name}\\b`, "i"));
    }
  });

  it("matches literal /reports submission regardless of case or surrounding whitespace", () => {
    expect(isReportsComposerCommand("/reports")).toBe(true);
    expect(isReportsComposerCommand("  /REPORTS  ")).toBe(true);
    expect(isReportsComposerCommand("/reports patch")).toBe(false);
    expect(isReportsComposerCommand("/clear")).toBe(false);
  });
});
