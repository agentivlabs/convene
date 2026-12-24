export type VaultReportGroupId =
  | "common"
  | "cip-007-r2"
  | "cip-004-r4"
  | "cip-005-r1"
  | "cip-010-r1";

export type VaultReportGroupFilter = "all" | VaultReportGroupId;

export interface VaultReportGroup {
  readonly id: VaultReportGroupId;
  readonly title: string;
  readonly shortLabel: string;
  readonly requirementCode: string;
  readonly file: string;
}

export interface VaultReportItem {
  readonly id: string;
  readonly groupId: VaultReportGroupId;
  readonly groupTitle: string;
  readonly requirementCode: string;
  readonly title: string;
  readonly description: string;
  readonly templateFile: string;
  readonly templateAnchor: string;
  readonly templatePath: string;
}

export const VAULT_REPORT_TEMPLATE_BASE_PATH =
  "06 AI Team/AI Team Knowledge/Templates/Utility/Reports/Requirement-Library";

export const VAULT_REPORT_GROUPS: ReadonlyArray<VaultReportGroup> = [
  {
    id: "common",
    title: "All requirements",
    shortLabel: "All requirements",
    requirementCode: "Common",
    file: "Common.md",
  },
  {
    id: "cip-007-r2",
    title: "Security patch management",
    shortLabel: "CIP-007 R2",
    requirementCode: "CIP-007 R2",
    file: "CIP-007-R2.md",
  },
  {
    id: "cip-004-r4",
    title: "Access management",
    shortLabel: "CIP-004 R4",
    requirementCode: "CIP-004 R4",
    file: "CIP-004-R4.md",
  },
  {
    id: "cip-005-r1",
    title: "Electronic Security Perimeters",
    shortLabel: "CIP-005 R1",
    requirementCode: "CIP-005 R1",
    file: "CIP-005-R1.md",
  },
  {
    id: "cip-010-r1",
    title: "Configuration change management",
    shortLabel: "CIP-010 R1",
    requirementCode: "CIP-010 R1",
    file: "CIP-010-R1.md",
  },
] as const;

interface RawVaultReportSpec {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

const RAW_VAULT_REPORTS_BY_GROUP: Record<VaultReportGroupId, ReadonlyArray<RawVaultReportSpec>> = {
  common: [
    {
      id: "status",
      title: "Status",
      description: "Current review status by applicable part and any open decisions",
    },
    {
      id: "evidence",
      title: "Evidence",
      description: "Inventory of supporting records with links to the relevant passages or entries",
    },
    {
      id: "gaps",
      title: "Gaps",
      description: "Expected evidence that is missing, incomplete or unavailable to the reviewer",
    },
    {
      id: "exceptions",
      title: "Exceptions",
      description: "Documented exceptions, their scope and outstanding issues",
    },
    {
      id: "deadlines",
      title: "Deadlines",
      description: "Upcoming and overdue obligations with the date and basis for each calculation",
    },
    {
      id: "ownership",
      title: "Ownership",
      description: "Accountable owners, SMEs, current contacts and approvers",
    },
    {
      id: "changes",
      title: "Changes",
      description: "Changes in the records and findings since the previous review",
    },
    {
      id: "audit",
      title: "Audit",
      description: "Audit readiness by part, including unresolved evidence requests",
    },
    {
      id: "sample",
      title: "Sample",
      description: "Supporting evidence for the selected audit sample",
    },
    {
      id: "rsaw",
      title: "RSAW",
      description: "Draft Reliability Standard Audit Worksheet with evidence references",
    },
    {
      id: "remediation",
      title: "Remediation",
      description: "Open corrective actions, assigned owners, target dates and closure evidence",
    },
    {
      id: "summary",
      title: "Summary",
      description:
        "Executive summary of decisions and outstanding issues for the CIP Senior Manager",
    },
    {
      id: "reconcile",
      title: "Reconcile",
      description:
        "Comparison across sources showing matches, conflicts and items that could not be verified",
    },
  ],
  "cip-007-r2": [
    {
      id: "patch-sources",
      title: "Patch sources",
      description: "Vendor and other patch sources mapped to assets, with coverage gaps",
    },
    {
      id: "patch-evaluations",
      title: "Patch evaluations",
      description: "Evaluation history and intervals for the 35-day review",
    },
    {
      id: "patch-applicability",
      title: "Patch applicability",
      description: "Applicable and non-applicable patches with recorded rationale",
    },
    {
      id: "patch-installations",
      title: "Patch installations",
      description: "Installation dates and verification records",
    },
    {
      id: "mitigation-plans",
      title: "Mitigation plans",
      description: "Open plans, planned completion dates and overdue actions",
    },
    {
      id: "extensions",
      title: "Extensions",
      description: "Extensions and the records showing who authorized them",
    },
    {
      id: "patch-reconciliation",
      title: "Patch reconciliation",
      description:
        "Vendor releases compared with evaluations, work orders and installation records",
    },
  ],
  "cip-004-r4": [
    {
      id: "authorized-users",
      title: "Authorized users",
      description: "Authorized personnel by system",
    },
    {
      id: "access-reconciliation",
      title: "Access reconciliation",
      description: "Active access compared with approved access",
    },
    {
      id: "quarterly-review",
      title: "Quarterly review",
      description: "Quarterly verification of access authorization records",
    },
    {
      id: "privilege-review",
      title: "Privilege review",
      description: "Review of whether electronic access remains appropriate",
    },
    {
      id: "orphaned-access",
      title: "Orphaned access",
      description: "Accounts with no identifiable current owner",
    },
    {
      id: "excessive-access",
      title: "Excessive access",
      description: "Access that may exceed documented job responsibilities",
    },
  ],
  "cip-005-r1": [
    {
      id: "perimeters",
      title: "Perimeters",
      description: "Inventory of Electronic Security Perimeters",
    },
    {
      id: "access-points",
      title: "Access points",
      description: "Inventory of Electronic Access Points",
    },
    {
      id: "firewall-rules",
      title: "Firewall rules",
      description: "Inbound and outbound permissions",
    },
    {
      id: "rule-justification",
      title: "Rule justification",
      description: "Rules with no documented business justification in the reviewed records",
    },
    {
      id: "firewall-reconciliation",
      title: "Firewall reconciliation",
      description: "Configured rules compared with approved permissions",
    },
  ],
  "cip-010-r1": [
    {
      id: "baselines",
      title: "Baselines",
      description: "Configuration baseline inventory",
    },
    {
      id: "deviations",
      title: "Deviations",
      description: "Changes from established baselines",
    },
    {
      id: "change-approvals",
      title: "Change approvals",
      description: "Changes and the corresponding authorizations",
    },
    {
      id: "baseline-updates",
      title: "Baseline updates",
      description: "Change completion dates compared with baseline updates for the 30-day review",
    },
    {
      id: "control-verification",
      title: "Control verification",
      description: "Records of security control verification following changes",
    },
    {
      id: "change-reconciliation",
      title: "Change reconciliation",
      description: "Change tickets compared with actual configurations",
    },
  ],
};

export const VAULT_REPORTS: ReadonlyArray<VaultReportItem> = VAULT_REPORT_GROUPS.flatMap((group) =>
  RAW_VAULT_REPORTS_BY_GROUP[group.id].map((spec) => ({
    id: spec.id,
    groupId: group.id,
    groupTitle: group.title,
    requirementCode: group.requirementCode,
    title: spec.title,
    description: spec.description,
    templateFile: group.file,
    templateAnchor: spec.id,
    templatePath: `${VAULT_REPORT_TEMPLATE_BASE_PATH}/${group.file}#${spec.id}`,
  })),
);

export const VAULT_REPORT_COUNT_BY_GROUP: Readonly<Record<VaultReportGroupId, number>> = {
  common: RAW_VAULT_REPORTS_BY_GROUP.common.length,
  "cip-007-r2": RAW_VAULT_REPORTS_BY_GROUP["cip-007-r2"].length,
  "cip-004-r4": RAW_VAULT_REPORTS_BY_GROUP["cip-004-r4"].length,
  "cip-005-r1": RAW_VAULT_REPORTS_BY_GROUP["cip-005-r1"].length,
  "cip-010-r1": RAW_VAULT_REPORTS_BY_GROUP["cip-010-r1"].length,
};

/** Literal `/reports` as the whole message opens the report browser instead of sending. */
export function isReportsComposerCommand(text: string): boolean {
  return /^\/reports\s*$/i.test(text.trim());
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFC")
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
    const rawHaystack =
      `${report.title} ${report.id} ${report.groupTitle} ${report.requirementCode} ${report.description} ${report.templateFile}#${report.templateAnchor}`.toLowerCase();
    const normalizedHaystack = normalizeSearchText(rawHaystack);
    return tokens.every(
      (token) => normalizedHaystack.includes(token) || rawHaystack.includes(token),
    );
  });
}

export function buildVaultReportPrompt(report: VaultReportItem): string {
  const reportLabel =
    report.groupId === "common"
      ? `${report.title} report`
      : `${report.requirementCode} ${report.title} report`;
  const scopePlaceholder =
    report.groupId === "common"
      ? "[standard / requirement, facility, and asset scope]"
      : "[facility and asset scope]";

  return [
    `Prepare the ${reportLabel} (${report.description}) for ${scopePlaceholder} covering [reporting period and cutoff] using [source records or approved project folders].`,
    `Use ${report.templatePath} when available in this workspace (or the approved project folders). Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.`,
  ].join("\n\n");
}
