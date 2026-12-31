import {
  VAULT_REPORT_GROUPS,
  VAULT_REPORTS,
  VAULT_REPORT_REVIEW,
} from "@t3tools/shared/vaultReportsCatalog";

export const conveneHelp = {
  webComposer: {
    command: "/reports",
    choices: VAULT_REPORTS.length,
    action:
      "Opens a picker. Selecting a report inserts an editable request without sending it or running a script.",
    templates: "Optional Convene Vault templates or approved project folders",
    review: VAULT_REPORT_REVIEW,
    standards: VAULT_REPORT_GROUPS.filter((group) => group.id !== "general").map((group) => ({
      standard: group.standardVersion ?? group.standardCode,
      title: group.title,
      reports: VAULT_REPORTS.filter((report) => report.groupId === group.id).map(
        (report) => report.title,
      ),
    })),
    generalViews: VAULT_REPORTS.filter((report) => report.kind === "general-view").map(
      ({ title, description }) => ({ title, description }),
    ),
  },
};
