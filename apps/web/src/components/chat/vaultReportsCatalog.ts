import {
  VAULT_REPORTS,
  VAULT_REPORT_GROUPS,
  VAULT_REPORT_REVIEW,
  formatVaultReportAvailabilityLabel,
  type VaultReportGroupFilter,
  type VaultReportGroupId,
  type VaultReportItem,
} from "@t3tools/shared/vaultReportsCatalog";

export {
  VAULT_REPORTS,
  VAULT_REPORT_GROUPS,
  VAULT_REPORT_BASE_PATH,
  VAULT_REPORT_REQUIREMENT_LIBRARY_PATH,
  formatVaultReportAvailabilityLabel,
  type VaultReportGroupFilter,
  type VaultReportItem,
} from "@t3tools/shared/vaultReportsCatalog";

export const VAULT_REPORT_COUNT_BY_GROUP: Readonly<Record<VaultReportGroupId, number>> =
  VAULT_REPORT_GROUPS.reduce(
    (counts, group) => {
      counts[group.id] = VAULT_REPORTS.filter((report) => report.groupId === group.id).length;
      return counts;
    },
    {} as Record<VaultReportGroupId, number>,
  );

/** Literal `/reports` as the whole message opens the report browser instead of sending. */
export function isReportsComposerCommand(text: string): boolean {
  return /^\/reports\s*$/i.test(text.trim());
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u002D\u2010-\u2015\u2212_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function expandRequirementRanges(value: string): string {
  const expanded: string[] = [];
  for (const match of value.matchAll(/\br(\d+)\s*[\u002D\u2010-\u2015\u2212]\s*r?(\d+)\b/gi)) {
    const start = Number.parseInt(match[1] ?? "", 10);
    const end = Number.parseInt(match[2] ?? "", 10);
    if (!Number.isNaN(start) && !Number.isNaN(end) && start <= end && end - start <= 20) {
      for (let num = start; num <= end; num += 1) {
        expanded.push(`r${num}`);
      }
    }
  }
  return expanded.join(" ");
}

export function filterVaultReports(
  query: string,
  groupId: VaultReportGroupFilter = "all",
): VaultReportItem[] {
  const scoped =
    groupId === "all"
      ? VAULT_REPORTS
      : VAULT_REPORTS.filter((report) => report.groupId === groupId);
  const cleaned = query.trim().replace(/^\/+/, "");
  const normalizedQuery = normalizeSearchText(cleaned);
  if (!normalizedQuery) {
    return [...scoped];
  }
  const tokens = normalizedQuery.split(" ");
  return scoped.filter((report) => {
    const availabilityLabel = formatVaultReportAvailabilityLabel(report.availability);
    const kindLabel =
      report.kind === "standard-report"
        ? "standard report"
        : report.kind === "focused-view"
          ? "focused view"
          : "general report view";
    const expandedRequirements = expandRequirementRanges(report.requirementCode);
    const rawHaystack = [
      report.title,
      report.id,
      report.groupTitle,
      report.standardCode,
      report.standardVersion ?? "",
      report.requirementCode,
      expandedRequirements,
      report.description,
      report.templatePath,
      availabilityLabel,
      kindLabel,
    ]
      .join(" ")
      .toLowerCase();
    const normalizedHaystack = normalizeSearchText(rawHaystack);
    return tokens.every(
      (token) => normalizedHaystack.includes(token) || rawHaystack.includes(token),
    );
  });
}

export function buildVaultReportPrompt(report: VaultReportItem): string {
  if (report.kind === "standard-report") {
    const standardLabel = report.standardVersion
      ? `${report.standardVersion} ${report.requirementCode.replace(/^CIP-\d+\s+/i, "")}`
      : report.requirementCode;
    // oxlint-disable-next-line t3code/no-em-dash-copy -- Preserve the existing agent request verbatim.
    const headerLine = `Prepare the ${report.id} (${report.title} — ${standardLabel}) report for [facility and asset scope] covering [reporting period and cutoff] using [source records or approved project folders].`;
    const guidanceParts =
      report.availability === "generated"
        ? [
            `Reference ${report.templatePath} (when available in this workspace, the Vault starter includes a local report generator and template; otherwise assemble from approved project folders).`,
          ]
        : [
            `Reference the template-ready structure at ${report.templatePath} when available in this workspace (or assemble from approved project folders).`,
          ];
    if (report.readinessPlanningNote) {
      guidanceParts.push(report.readinessPlanningNote);
    }
    guidanceParts.push(VAULT_REPORT_REVIEW);
    return [headerLine, guidanceParts.join(" ")].join("\n\n");
  }

  const reportLabel =
    report.kind === "general-view"
      ? `${report.title} report`
      : `${report.requirementCode} ${report.title} report`;
  const scopePlaceholder =
    report.kind === "general-view"
      ? "[standard / requirement, facility, and asset scope]"
      : "[facility and asset scope]";

  return [
    `Prepare the ${reportLabel} (${report.description}) for ${scopePlaceholder} covering [reporting period and cutoff] using [source records or approved project folders].`,
    `Use ${report.templatePath} when available in this workspace (or the approved project folders). ${VAULT_REPORT_REVIEW}`,
  ].join("\n\n");
}
