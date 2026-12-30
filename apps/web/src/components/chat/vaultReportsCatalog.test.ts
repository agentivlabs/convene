import { describe, expect, it } from "vite-plus/test";

import {
  VAULT_REPORTS,
  VAULT_REPORT_BASE_PATH,
  VAULT_REPORT_COUNT_BY_GROUP,
  VAULT_REPORT_GROUPS,
  VAULT_REPORT_REQUIREMENT_LIBRARY_PATH,
  buildVaultReportPrompt,
  filterVaultReports,
  formatVaultReportAvailabilityLabel,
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
  "aj",
  "larry",
  "felix",
];

describe("vaultReportsCatalog", () => {
  it("defines all 54 NERC CIP Vault report choices (17 standard + 13 general + 24 focused) in numerical order", () => {
    expect(VAULT_REPORTS).toHaveLength(54);
    expect(VAULT_REPORTS.filter((report) => report.kind === "standard-report")).toHaveLength(17);
    expect(VAULT_REPORTS.filter((report) => report.kind === "general-view")).toHaveLength(13);
    expect(VAULT_REPORTS.filter((report) => report.kind === "focused-view")).toHaveLength(24);

    expect(VAULT_REPORT_GROUPS.map((group) => group.id)).toEqual([
      "general",
      "cip-002",
      "cip-003",
      "cip-004",
      "cip-005",
      "cip-006",
      "cip-007",
      "cip-008",
      "cip-009",
      "cip-010",
      "cip-011",
      "cip-012",
      "cip-013",
      "cip-014",
      "cip-015",
    ]);

    expect(VAULT_REPORT_GROUPS[0]?.title).toBe("General report views");
    expect(VAULT_REPORT_GROUPS.map((group) => VAULT_REPORT_COUNT_BY_GROUP[group.id])).toEqual([
      13, 4, 1, 7, 6, 1, 8, 1, 1, 7, 1, 1, 1, 1, 1,
    ]);
  });

  it("distinguishes the 4 Generated CIP-002 reports from the 50 Template-ready choices", () => {
    const generated = VAULT_REPORTS.filter((report) => report.availability === "generated");
    const templateReady = VAULT_REPORTS.filter(
      (report) => report.availability === "template-ready",
    );

    expect(generated).toHaveLength(4);
    expect(templateReady).toHaveLength(50);
    expect(generated.map((report) => report.id)).toEqual([
      "CIP-002-Registration-and-Facility-Inventory",
      "CIP-002-BES-Cyber-System-Categorization",
      "CIP-002-Manager-and-Delegation-Matrix",
      "CIP-002-Transfer-and-Scope-Audit",
    ]);
    expect(formatVaultReportAvailabilityLabel("generated")).toBe("Generated");
    expect(formatVaultReportAvailabilityLabel("template-ready")).toBe("Template-ready");
  });

  it("keeps every report id and template path unique and properly linked across all 17 standard reports and 37 library views", () => {
    const ids = new Set(VAULT_REPORTS.map((report) => report.id));
    const paths = new Set(VAULT_REPORTS.map((report) => report.templatePath));
    expect(ids.size).toBe(54);
    expect(paths.size).toBe(54);

    const standardIds = VAULT_REPORTS.filter((report) => report.kind === "standard-report").map(
      (report) => report.id,
    );
    expect(standardIds).toEqual([
      "CIP-002-Registration-and-Facility-Inventory",
      "CIP-002-BES-Cyber-System-Categorization",
      "CIP-002-Manager-and-Delegation-Matrix",
      "CIP-002-Transfer-and-Scope-Audit",
      "CIP-003-Security-Management-and-Authority-Report",
      "CIP-004-Personnel-Training-and-Access-Report",
      "CIP-005-ESP-and-Remote-Access-Report",
      "CIP-006-Physical-Security-and-PACS-Report",
      "CIP-007-System-Security-and-Patch-Report",
      "CIP-008-Incident-Response-and-Testing-Report",
      "CIP-009-Recovery-Plan-and-Testing-Report",
      "CIP-010-Config-Change-and-VA-Report",
      "CIP-011-BCSI-Protection-and-Disposal-Report",
      "CIP-012-Control-Center-Comms-Report",
      "CIP-013-Supply-Chain-Risk-Report",
      "CIP-014-Physical-Transmission-Security-Report",
      "CIP-015-INSM-Readiness-and-Monitoring-Report",
    ]);

    for (const report of VAULT_REPORTS) {
      if (report.kind === "standard-report") {
        expect(report.templatePath).toBe(`${VAULT_REPORT_BASE_PATH}/${report.templateFile}`);
      } else {
        expect(report.templateAnchor).toBe(report.id);
        expect(report.templatePath).toBe(
          `${VAULT_REPORT_REQUIREMENT_LIBRARY_PATH}/${report.templateFile}#${report.id}`,
        );
      }
    }

    // Verify focused views live under their corresponding standards
    expect(
      VAULT_REPORTS.filter(
        (report) => report.groupId === "cip-005" && report.kind === "focused-view",
      ).map((report) => report.id),
    ).toEqual([
      "perimeters",
      "access-points",
      "firewall-rules",
      "rule-justification",
      "firewall-reconciliation",
    ]);
  });

  it("filters by standard code (CIP-009, CIP-011), topic, focused view, and availability", () => {
    expect(filterVaultReports("", "all")).toHaveLength(54);
    expect(filterVaultReports("", "general")).toHaveLength(13);
    expect(filterVaultReports("", "cip-005")).toHaveLength(6);

    expect(filterVaultReports("CIP-009", "all").map((report) => report.id)).toEqual([
      "CIP-009-Recovery-Plan-and-Testing-Report",
    ]);
    expect(filterVaultReports("CIP-009 R2", "all").map((report) => report.id)).toEqual([
      "CIP-009-Recovery-Plan-and-Testing-Report",
    ]);
    // Copy/paste regression: U+2011 non-breaking hyphen and U+00A0 non-breaking space
    expect(filterVaultReports("CIP\u2011009 R2", "all").map((report) => report.id)).toEqual([
      "CIP-009-Recovery-Plan-and-Testing-Report",
    ]);
    expect(filterVaultReports("CIP\u2011009\u00A0R2", "all").map((report) => report.id)).toEqual([
      "CIP-009-Recovery-Plan-and-Testing-Report",
    ]);
    expect(filterVaultReports("CIP-009 R4", "all")).toEqual([]);
    expect(filterVaultReports("CIP-007 R3", "all").map((report) => report.id)).toEqual([
      "CIP-007-System-Security-and-Patch-Report",
    ]);
    expect(filterVaultReports("CIP-005 R2", "all").map((report) => report.id)).toEqual([
      "CIP-005-ESP-and-Remote-Access-Report",
    ]);
    expect(filterVaultReports("CIP-014 R4", "all").map((report) => report.id)).toEqual([
      "CIP-014-Physical-Transmission-Security-Report",
    ]);
    expect(filterVaultReports("CIP-011", "all").map((report) => report.id)).toEqual([
      "CIP-011-BCSI-Protection-and-Disposal-Report",
    ]);
    expect(filterVaultReports("bcsi", "all").map((report) => report.id)).toEqual([
      "CIP-004-Personnel-Training-and-Access-Report",
      "CIP-011-BCSI-Protection-and-Disposal-Report",
    ]);
    expect(filterVaultReports("firewall rules", "all").map((report) => report.id)).toEqual([
      "firewall-rules",
      "firewall-reconciliation",
    ]);
    expect(filterVaultReports("generated", "all").map((report) => report.id)).toEqual([
      "CIP-002-Registration-and-Facility-Inventory",
      "CIP-002-BES-Cyber-System-Categorization",
      "CIP-002-Manager-and-Delegation-Matrix",
      "CIP-002-Transfer-and-Scope-Audit",
    ]);
    for (const query of [
      "35-day",
      "CIP-007 35-day",
      "CIP-007-35-day",
      "CIP-007\u201435-day",
      "CIP-007-35 \u2013 day",
      "CIP-007 \u2013 35 day review",
    ]) {
      expect(filterVaultReports(query).map((report) => report.id)).toEqual(["patch-evaluations"]);
    }
    for (const query of ["CIP-010-30-day", "CIP-010-30 day"]) {
      expect(filterVaultReports(query).map((report) => report.id)).toEqual(["baseline-updates"]);
    }
    expect(filterVaultReports("nonexistent-report-xyz", "all")).toEqual([]);
  });

  it("matches versioned CIP identifiers only as prefixes of the report's standard version", () => {
    for (const query of ["CIP-010-1", "CIP\u00A0010-1", "CIP-010 \u2013 1", "CIP-010-1-R1"]) {
      expect(filterVaultReports(query)).toEqual([]);
    }
    expect(filterVaultReports("CIP-004-4-training")).toEqual([]);
    expect(filterVaultReports("training_CIP-004-4")).toEqual([]);
    expect(filterVaultReports("cip\u2011004\u20114\u00A0R4")).toEqual([]);
    expect(filterVaultReports("CIP-007-7")).toEqual([]);
    expect(filterVaultReports("CIP-007-7-day")).toEqual([]);
    expect(filterVaultReports("CIP-010-1 day")).toEqual([]);
    expect(filterVaultReports("CIP-007-35", "cip-007")).toEqual([]);
    expect(filterVaultReports("CIP-002-1a")).toEqual([]);

    expect(filterVaultReports("CIP-007-6 R2 35-day").map((report) => report.id)).toEqual([
      "patch-evaluations",
    ]);
    const cip002 = filterVaultReports("", "cip-002");
    expect(filterVaultReports("CIP-002-5")).toEqual(cip002);
    expect(filterVaultReports("CIP-002-5.")).toEqual(cip002);
    expect(filterVaultReports("CIP 002 \u2013 5.1A")).toEqual(cip002);
    expect(filterVaultReports("CIP-002-5.1", "cip-004")).toEqual([]);
    expect(
      filterVaultReports("manager cip\u2011002\u20115.1A\u00A0R2", "cip-002").map(
        (report) => report.id,
      ),
    ).toEqual(["CIP-002-Manager-and-Delegation-Matrix"]);
  });

  it("builds concise editable plain-language prompts without template bodies or script execution", () => {
    const cip002 = VAULT_REPORTS.find(
      (report) => report.id === "CIP-002-Registration-and-Facility-Inventory",
    )!;
    const cip009 = VAULT_REPORTS.find(
      (report) => report.id === "CIP-009-Recovery-Plan-and-Testing-Report",
    )!;
    const firewallRules = VAULT_REPORTS.find((report) => report.id === "firewall-rules")!;
    const cip015 = VAULT_REPORTS.find(
      (report) => report.id === "CIP-015-INSM-Readiness-and-Monitoring-Report",
    )!;

    const cip002Prompt = buildVaultReportPrompt(cip002);
    expect(cip002Prompt).toContain("CIP-002-Registration-and-Facility-Inventory");
    expect(cip002Prompt).toContain(
      "06 AI Team/AI Team Knowledge/Templates/Utility/Reports/CIP-002/CIP-002-Registration-and-Facility-Inventory.md",
    );
    expect(cip002Prompt).toContain("local report generator");
    expect(cip002Prompt).toContain(
      "Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.",
    );

    const cip009Prompt = buildVaultReportPrompt(cip009);
    expect(cip009Prompt).toContain("CIP-009-Recovery-Plan-and-Testing-Report");
    expect(cip009Prompt).toContain(
      "06 AI Team/AI Team Knowledge/Templates/Utility/Reports/CIP-009/CIP-009-Recovery-Plan-and-Testing-Report.md",
    );
    expect(cip009Prompt).toContain("template-ready");
    expect(cip009Prompt).toContain(
      "Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.",
    );

    const firewallPrompt = buildVaultReportPrompt(firewallRules);
    expect(firewallPrompt).toContain("CIP-005 R1 Firewall rules report");
    expect(firewallPrompt).toContain(
      "06 AI Team/AI Team Knowledge/Templates/Utility/Reports/Requirement-Library/CIP-005-R1.md#firewall-rules",
    );

    const cip015Prompt = buildVaultReportPrompt(cip015);
    expect(cip015Prompt).toContain("readiness planning");
    expect(cip015Prompt).not.toMatch(/2028|2030/);

    // No template markdown tables/frontmatter bodies or shell script commands embedded
    for (const report of VAULT_REPORTS) {
      const prompt = buildVaultReportPrompt(report);
      expect(prompt).not.toContain("---");
      expect(prompt).not.toContain("python3");
      expect(prompt).not.toContain("generate-cip-report.py");
      expect(prompt.length).toBeLessThan(800);
    }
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
    expect(isReportsComposerCommand("/reports cip-009")).toBe(false);
    expect(isReportsComposerCommand("/clear")).toBe(false);
  });
});
