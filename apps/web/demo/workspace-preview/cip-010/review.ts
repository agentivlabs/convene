// Fictional records for a repeatable, offline walkthrough. No network access is needed.
export const periods = ["December 2026", "November 2026", "October 2026"] as const;
export type Period = (typeof periods)[number];
export const assets = { "NR-GW-01": "Gateway", "NR-HIS-01": "Historian" } as const;
type Asset = keyof typeof assets;
export type Scope = "All assets" | Asset;

interface Service {
  readonly protocol: "TCP" | "UDP";
  readonly port: number;
  readonly service: string;
}

interface Justification extends Service {
  readonly id: string;
  readonly role: (typeof assets)[Asset];
  readonly reason: string;
}

export const library: readonly Justification[] = [
  {
    id: "J-101",
    role: "Gateway",
    protocol: "TCP",
    port: 443,
    service: "HTTPS",
    reason: "Operators check gateway health from the station console.",
  },
  {
    id: "J-102",
    role: "Gateway",
    protocol: "TCP",
    port: 4840,
    service: "OPC UA",
    reason: "The historian collects telemetry from the gateway for trend analysis.",
  },
  {
    id: "J-103",
    role: "Historian",
    protocol: "TCP",
    port: 443,
    service: "HTTPS",
    reason: "Shift leads retrieve historical trends during event reviews.",
  },
  {
    id: "J-104",
    role: "Historian",
    protocol: "TCP",
    port: 1433,
    service: "SQL Server",
    reason: "The reporting service reads interval data for daily operating summaries.",
  },
  {
    id: "J-105",
    role: "Gateway",
    protocol: "TCP",
    port: 8443,
    service: "HTTPS",
    reason: "Technicians retrieve diagnostics from the gateway support portal.",
  },
];

interface PortRecord extends Service {
  readonly asset: Asset;
}

export const baseline: readonly PortRecord[] = [
  { asset: "NR-GW-01", protocol: "TCP", port: 443, service: "HTTPS" },
  { asset: "NR-GW-01", protocol: "TCP", port: 4840, service: "OPC UA" },
  { asset: "NR-HIS-01", protocol: "TCP", port: 443, service: "HTTPS" },
  { asset: "NR-HIS-01", protocol: "TCP", port: 1433, service: "SQL Server" },
];

const inventories: Record<Period, readonly PortRecord[]> = {
  "October 2026": baseline,
  "November 2026": baseline,
  "December 2026": [
    ...baseline,
    { asset: "NR-HIS-01", protocol: "TCP", port: 8443, service: "HTTPS" },
  ],
};

function sameService(a: Service, b: Service) {
  return a.protocol === b.protocol && a.port === b.port && a.service === b.service;
}

export function review(period: Period, scope: Scope) {
  const previousPeriod = periods[periods.indexOf(period) + 1];
  const observed = inventories[period].filter(
    (row) => scope === "All assets" || row.asset === scope,
  );
  const rows = observed.map((row) => {
    const matches = (item: PortRecord) => item.asset === row.asset && sameService(item, row);
    const inBaseline = baseline.some(matches);
    const newSince =
      previousPeriod && !inventories[previousPeriod].some(matches) ? previousPeriod : undefined;
    const justification = library.find(
      (item) => item.role === assets[row.asset] && sameService(item, row),
    );
    const otherRole = library.find(
      (item) => item.role !== assets[row.asset] && sameService(item, row),
    );
    return { ...row, inBaseline, newSince, justification, otherRole };
  });
  const open = rows.filter((row) => !row.inBaseline || !row.justification);
  return { period, previousPeriod, scope, rows, open, matched: rows.length - open.length };
}

export type Review = ReturnType<typeof review>;

export function inventorySources({ period, previousPeriod }: Review) {
  return previousPeriod
    ? `${previousPeriod} and ${period} port inventories`
    : `${period} port inventory`;
}

export function followUp(row: Review["open"][number]) {
  return [
    !row.inBaseline &&
      (row.newSince
        ? `This port is absent from BL-104 and the ${row.newSince} inventory.`
        : "This port is absent from BL-104."),
    !row.justification &&
      row.otherRole &&
      `${row.otherRole.id} applies only to the ${row.otherRole.role.toLowerCase()} role.`,
    "Ask the owner for the business need and change record.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function draftText(result: Review, note: string) {
  const lines = result.rows.map((row) =>
    [
      `${row.asset} (${assets[row.asset]})`,
      `${row.protocol} ${row.port}`,
      row.service,
      row.inBaseline ? "Listed" : "New",
      row.justification
        ? `${row.justification.id} · ${row.justification.reason}`
        : "Needs review — no matching reason for this role",
    ].join(" | "),
  );
  const pending = result.open.length;
  return [
    "# Ports and services justifications",
    "Draft for human review · Fictional records · No approvals or baseline changes",
    `North River Control Center · ${result.period} · ${result.scope}`,
    `Sources — baseline BL-104, ${inventorySources(result)}, justification library JL-05.`,
    [
      "Asset | Port | Service | Baseline | Justification",
      "--- | --- | --- | --- | ---",
      ...lines,
    ].join("\n"),
    `${result.matched} of ${result.rows.length} services matched both the baseline and the library.`,
    pending ? "## Needs review" : "No open items.",
    ...result.open.map((row) => `${row.asset} · ${row.protocol} ${row.port} — ${followUp(row)}`),
    note ? "## Reviewer note\n\n    " + note.replaceAll("\n", "\n    ") : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
