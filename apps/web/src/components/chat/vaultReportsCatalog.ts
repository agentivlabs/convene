export type VaultReportGroupId =
  | "general"
  | "cip-002"
  | "cip-003"
  | "cip-004"
  | "cip-005"
  | "cip-006"
  | "cip-007"
  | "cip-008"
  | "cip-009"
  | "cip-010"
  | "cip-011"
  | "cip-012"
  | "cip-013"
  | "cip-014"
  | "cip-015";

export type VaultReportGroupFilter = "all" | VaultReportGroupId;
export type VaultReportAvailability = "generated" | "template-ready";
export type VaultReportKind = "general-view" | "standard-report" | "focused-view";

export interface VaultReportGroup {
  readonly id: VaultReportGroupId;
  readonly standardCode: string;
  readonly standardVersion?: string;
  readonly title: string;
  readonly shortLabel: string;
  readonly focusedSectionLabel?: string;
}

export interface VaultReportItem {
  readonly id: string;
  readonly kind: VaultReportKind;
  readonly availability: VaultReportAvailability;
  readonly groupId: VaultReportGroupId;
  readonly groupTitle: string;
  readonly standardCode: string;
  readonly standardVersion?: string;
  readonly requirementCode: string;
  readonly title: string;
  readonly description: string;
  readonly templateFile: string;
  readonly templateAnchor?: string;
  readonly templatePath: string;
  readonly readinessPlanningNote?: string;
}

export const VAULT_REPORT_BASE_PATH = "06 AI Team/AI Team Knowledge/Templates/Utility/Reports";
export const VAULT_REPORT_REQUIREMENT_LIBRARY_PATH = `${VAULT_REPORT_BASE_PATH}/Requirement-Library`;

export const VAULT_REPORT_GROUPS: ReadonlyArray<VaultReportGroup> = [
  {
    id: "general",
    standardCode: "General",
    title: "General report views",
    shortLabel: "General views",
  },
  {
    id: "cip-002",
    standardCode: "CIP-002",
    standardVersion: "CIP-002-5.1a",
    title: "BES Cyber System Categorization",
    shortLabel: "CIP-002",
  },
  {
    id: "cip-003",
    standardCode: "CIP-003",
    standardVersion: "CIP-003-9",
    title: "Security Management Controls",
    shortLabel: "CIP-003",
  },
  {
    id: "cip-004",
    standardCode: "CIP-004",
    standardVersion: "CIP-004-7",
    title: "Personnel & Training",
    shortLabel: "CIP-004",
    focusedSectionLabel: "Focused views · CIP-004 R4",
  },
  {
    id: "cip-005",
    standardCode: "CIP-005",
    standardVersion: "CIP-005-7",
    title: "Electronic Security Perimeter(s)",
    shortLabel: "CIP-005",
    focusedSectionLabel: "Focused views · CIP-005 R1",
  },
  {
    id: "cip-006",
    standardCode: "CIP-006",
    standardVersion: "CIP-006-6",
    title: "Physical Security of BES Cyber Systems",
    shortLabel: "CIP-006",
  },
  {
    id: "cip-007",
    standardCode: "CIP-007",
    standardVersion: "CIP-007-6",
    title: "Systems Security Management",
    shortLabel: "CIP-007",
    focusedSectionLabel: "Focused views · CIP-007 R2",
  },
  {
    id: "cip-008",
    standardCode: "CIP-008",
    standardVersion: "CIP-008-6",
    title: "Incident Reporting and Response Planning",
    shortLabel: "CIP-008",
  },
  {
    id: "cip-009",
    standardCode: "CIP-009",
    standardVersion: "CIP-009-6",
    title: "Recovery Plans for BES Cyber Systems",
    shortLabel: "CIP-009",
  },
  {
    id: "cip-010",
    standardCode: "CIP-010",
    standardVersion: "CIP-010-4",
    title: "Configuration Change Management & Vulnerability Assessments",
    shortLabel: "CIP-010",
    focusedSectionLabel: "Focused views · CIP-010 R1",
  },
  {
    id: "cip-011",
    standardCode: "CIP-011",
    standardVersion: "CIP-011-3",
    title: "Information Protection",
    shortLabel: "CIP-011",
  },
  {
    id: "cip-012",
    standardCode: "CIP-012",
    standardVersion: "CIP-012-2",
    title: "Communications between Control Centers",
    shortLabel: "CIP-012",
  },
  {
    id: "cip-013",
    standardCode: "CIP-013",
    standardVersion: "CIP-013-2",
    title: "Supply Chain Risk Management",
    shortLabel: "CIP-013",
  },
  {
    id: "cip-014",
    standardCode: "CIP-014",
    standardVersion: "CIP-014-3",
    title: "Physical Security",
    shortLabel: "CIP-014",
  },
  {
    id: "cip-015",
    standardCode: "CIP-015",
    standardVersion: "CIP-015-1",
    title: "Internal Network Security Monitoring",
    shortLabel: "CIP-015",
  },
] as const;

interface RawStandardReportSpec {
  readonly id: string;
  readonly groupId: Exclude<VaultReportGroupId, "general">;
  readonly availability: VaultReportAvailability;
  readonly requirementCode: string;
  readonly title: string;
  readonly description: string;
  readonly templateSubpath: string;
  readonly readinessPlanningNote?: string;
}

interface RawLibraryViewSpec {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

const STANDARD_REPORT_SPECS: ReadonlyArray<RawStandardReportSpec> = [
  {
    id: "CIP-002-Registration-and-Facility-Inventory",
    groupId: "cip-002",
    availability: "generated",
    requirementCode: "CIP-002 R1",
    title: "Registration and Facility Inventory",
    description: "Registered entity, region, and facility inventory under CIP-002-5.1a R1",
    templateSubpath: "CIP-002/CIP-002-Registration-and-Facility-Inventory.md",
  },
  {
    id: "CIP-002-BES-Cyber-System-Categorization",
    groupId: "cip-002",
    availability: "generated",
    requirementCode: "CIP-002 R1",
    title: "BES Cyber System Categorization",
    description:
      "High, medium, and low impact BES Cyber System categorization under CIP-002-5.1a R1",
    templateSubpath: "CIP-002/CIP-002-BES-Cyber-System-Categorization.md",
  },
  {
    id: "CIP-002-Manager-and-Delegation-Matrix",
    groupId: "cip-002",
    availability: "generated",
    requirementCode: "CIP-002 R2",
    title: "Manager and Delegation Matrix",
    description:
      "CIP Senior Manager approvals, delegations, and authority dates under CIP-002-5.1a R2",
    templateSubpath: "CIP-002/CIP-002-Manager-and-Delegation-Matrix.md",
  },
  {
    id: "CIP-002-Transfer-and-Scope-Audit",
    groupId: "cip-002",
    availability: "generated",
    requirementCode: "CIP-002 R1, R2",
    title: "Transfer and Scope Audit",
    description:
      "Facility transfers, scope changes, and period splits under CIP-002-5.1a R1 and R2",
    templateSubpath: "CIP-002/CIP-002-Transfer-and-Scope-Audit.md",
  },
  {
    id: "CIP-003-Security-Management-and-Authority-Report",
    groupId: "cip-003",
    availability: "template-ready",
    requirementCode: "CIP-003 R1–R4",
    title: "Security Management and Authority Report",
    description:
      "Cyber security policies, low-impact controls, CIP Senior Manager authority, and delegations",
    templateSubpath: "CIP-003/CIP-003-Security-Management-and-Authority-Report.md",
  },
  {
    id: "CIP-004-Personnel-Training-and-Access-Report",
    groupId: "cip-004",
    availability: "template-ready",
    requirementCode: "CIP-004 R1–R6",
    title: "Personnel, Training, and Access Report",
    description:
      "Security awareness, training, personnel risk assessments, access management, revocation, and BCSI access",
    templateSubpath: "CIP-004/CIP-004-Personnel-Training-and-Access-Report.md",
  },
  {
    id: "CIP-005-ESP-and-Remote-Access-Report",
    groupId: "cip-005",
    availability: "template-ready",
    requirementCode: "CIP-005 R1–R3",
    title: "ESP and Remote Access Report",
    description:
      "Electronic Security Perimeters, interactive remote access controls, and vendor remote access",
    templateSubpath: "CIP-005/CIP-005-ESP-and-Remote-Access-Report.md",
  },
  {
    id: "CIP-006-Physical-Security-and-PACS-Report",
    groupId: "cip-006",
    availability: "template-ready",
    requirementCode: "CIP-006 R1–R3",
    title: "Physical Security and PACS Report",
    description:
      "Physical Security Perimeters, visitor controls, PACS maintenance, and testing records",
    templateSubpath: "CIP-006/CIP-006-Physical-Security-and-PACS-Report.md",
  },
  {
    id: "CIP-007-System-Security-and-Patch-Report",
    groupId: "cip-007",
    availability: "template-ready",
    requirementCode: "CIP-007 R1–R5",
    title: "System Security and Patch Report",
    description:
      "Ports and services, security patch management, malware prevention, event monitoring, and system access",
    templateSubpath: "CIP-007/CIP-007-System-Security-and-Patch-Report.md",
  },
  {
    id: "CIP-008-Incident-Response-and-Testing-Report",
    groupId: "cip-008",
    availability: "template-ready",
    requirementCode: "CIP-008 R1–R4",
    title: "Incident Response and Testing Report",
    description:
      "Cyber Security Incident response plans, implementation, testing, lessons learned, and reporting",
    templateSubpath: "CIP-008/CIP-008-Incident-Response-and-Testing-Report.md",
  },
  {
    id: "CIP-009-Recovery-Plan-and-Testing-Report",
    groupId: "cip-009",
    availability: "template-ready",
    requirementCode: "CIP-009 R1–R3",
    title: "Recovery Plan and Testing Report",
    description:
      "BES Cyber System recovery plans, backups, operational testing, and recovery plan updates",
    templateSubpath: "CIP-009/CIP-009-Recovery-Plan-and-Testing-Report.md",
  },
  {
    id: "CIP-010-Config-Change-and-VA-Report",
    groupId: "cip-010",
    availability: "template-ready",
    requirementCode: "CIP-010 R1–R4",
    title: "Configuration Change and Vulnerability Assessment Report",
    description:
      "Baseline configuration changes, monitoring, vulnerability assessments, and transient cyber assets",
    templateSubpath: "CIP-010/CIP-010-Config-Change-and-VA-Report.md",
  },
  {
    id: "CIP-011-BCSI-Protection-and-Disposal-Report",
    groupId: "cip-011",
    availability: "template-ready",
    requirementCode: "CIP-011 R1–R2",
    title: "BCSI Protection and Disposal Report",
    description:
      "BES Cyber System Information protection, storage controls, reuse, and disposal records",
    templateSubpath: "CIP-011/CIP-011-BCSI-Protection-and-Disposal-Report.md",
  },
  {
    id: "CIP-012-Control-Center-Comms-Report",
    groupId: "cip-012",
    availability: "template-ready",
    requirementCode: "CIP-012 R1",
    title: "Control Center Communications Report",
    description: "Protection of real-time assessment and monitoring data between Control Centers",
    templateSubpath: "CIP-012/CIP-012-Control-Center-Comms-Report.md",
  },
  {
    id: "CIP-013-Supply-Chain-Risk-Report",
    groupId: "cip-013",
    availability: "template-ready",
    requirementCode: "CIP-013 R1–R3",
    title: "Supply Chain Risk Report",
    description:
      "Supply chain cyber security risk management plan, procurement controls, and periodic reviews",
    templateSubpath: "CIP-013/CIP-013-Supply-Chain-Risk-Report.md",
  },
  {
    id: "CIP-014-Physical-Transmission-Security-Report",
    groupId: "cip-014",
    availability: "template-ready",
    requirementCode: "CIP-014 R1–R6",
    title: "Physical Transmission Security Report",
    description:
      "Applicability-dependent transmission station and substation physical security risk assessments and plans",
    templateSubpath: "CIP-014/CIP-014-Physical-Transmission-Security-Report.md",
  },
  {
    id: "CIP-015-INSM-Readiness-and-Monitoring-Report",
    groupId: "cip-015",
    availability: "template-ready",
    requirementCode: "CIP-015 R1–R3",
    title: "INSM Readiness and Monitoring Report",
    description:
      "Future readiness assessment for Internal Network Security Monitoring coverage, retention, and architecture",
    templateSubpath: "CIP-015/CIP-015-INSM-Readiness-and-Monitoring-Report.md",
    readinessPlanningNote:
      "Frame this as readiness planning and current monitoring coverage without assuming future regulatory effective dates.",
  },
];

const GENERAL_VIEW_SPECS: ReadonlyArray<RawLibraryViewSpec> = [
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
    description: "Executive summary of decisions and outstanding issues for the CIP Senior Manager",
  },
  {
    id: "reconcile",
    title: "Reconcile",
    description:
      "Comparison across sources showing matches, conflicts and items that could not be verified",
  },
];

interface FocusedViewGroupConfig {
  readonly requirementCode: string;
  readonly file: string;
  readonly specs: ReadonlyArray<RawLibraryViewSpec>;
}

const FOCUSED_VIEWS_BY_GROUP: Partial<Record<VaultReportGroupId, FocusedViewGroupConfig>> = {
  "cip-004": {
    requirementCode: "CIP-004 R4",
    file: "CIP-004-R4.md",
    specs: [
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
  },
  "cip-005": {
    requirementCode: "CIP-005 R1",
    file: "CIP-005-R1.md",
    specs: [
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
  },
  "cip-007": {
    requirementCode: "CIP-007 R2",
    file: "CIP-007-R2.md",
    specs: [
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
  },
  "cip-010": {
    requirementCode: "CIP-010 R1",
    file: "CIP-010-R1.md",
    specs: [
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
  },
};

export const VAULT_REPORTS: ReadonlyArray<VaultReportItem> = VAULT_REPORT_GROUPS.flatMap(
  (group) => {
    if (group.id === "general") {
      return GENERAL_VIEW_SPECS.map((spec) => ({
        id: spec.id,
        kind: "general-view" as const,
        availability: "template-ready" as const,
        groupId: group.id,
        groupTitle: group.title,
        standardCode: group.standardCode,
        requirementCode: "General",
        title: spec.title,
        description: spec.description,
        templateFile: "Common.md",
        templateAnchor: spec.id,
        templatePath: `${VAULT_REPORT_REQUIREMENT_LIBRARY_PATH}/Common.md#${spec.id}`,
      }));
    }

    const standardReports: VaultReportItem[] = STANDARD_REPORT_SPECS.filter(
      (spec) => spec.groupId === group.id,
    ).map((spec) => ({
      id: spec.id,
      kind: "standard-report" as const,
      availability: spec.availability,
      groupId: group.id,
      groupTitle: group.title,
      standardCode: group.standardCode,
      ...(group.standardVersion ? { standardVersion: group.standardVersion } : {}),
      requirementCode: spec.requirementCode,
      title: spec.title,
      description: spec.description,
      templateFile: spec.templateSubpath,
      templatePath: `${VAULT_REPORT_BASE_PATH}/${spec.templateSubpath}`,
      ...(spec.readinessPlanningNote ? { readinessPlanningNote: spec.readinessPlanningNote } : {}),
    }));

    const focusedConfig = FOCUSED_VIEWS_BY_GROUP[group.id];
    const focusedViews: VaultReportItem[] = focusedConfig
      ? focusedConfig.specs.map((spec) => ({
          id: spec.id,
          kind: "focused-view" as const,
          availability: "template-ready" as const,
          groupId: group.id,
          groupTitle: group.title,
          standardCode: group.standardCode,
          ...(group.standardVersion ? { standardVersion: group.standardVersion } : {}),
          requirementCode: focusedConfig.requirementCode,
          title: spec.title,
          description: spec.description,
          templateFile: focusedConfig.file,
          templateAnchor: spec.id,
          templatePath: `${VAULT_REPORT_REQUIREMENT_LIBRARY_PATH}/${focusedConfig.file}#${spec.id}`,
        }))
      : [];

    return [...standardReports, ...focusedViews];
  },
);

export const VAULT_REPORT_COUNT_BY_GROUP: Readonly<Record<VaultReportGroupId, number>> =
  VAULT_REPORT_GROUPS.reduce(
    (counts, group) => {
      counts[group.id] = VAULT_REPORTS.filter((report) => report.groupId === group.id).length;
      return counts;
    },
    {} as Record<VaultReportGroupId, number>,
  );

export function formatVaultReportAvailabilityLabel(availability: VaultReportAvailability): string {
  return availability === "generated" ? "Generated" : "Template-ready";
}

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
  const versionPrefixes = cleaned
    .toLowerCase()
    .replace(/[\s_/]+/g, " ")
    .replace(/ ?(?:[-\u2010-\u2015\u2212] ?)+/g, "-")
    .replace(/\bcip /g, "cip-")
    // The catalog's 30-day and 35-day review intervals stay topics even after a standard's dash.
    .replace(/-(?:30|35)[ -]day\b/g, " ")
    .match(/\bcip-\d{3}-\d[\da-z.]*/g);
  const tokens = normalizedQuery.split(" ");
  return scoped.filter((report) => {
    if (
      versionPrefixes?.some((prefix) => !report.standardVersion?.toLowerCase().startsWith(prefix))
    ) {
      return false;
    }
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
    guidanceParts.push(
      "Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.",
    );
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
    `Use ${report.templatePath} when available in this workspace (or the approved project folders). Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.`,
  ].join("\n\n");
}
