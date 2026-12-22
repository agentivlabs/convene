export type MobileStageLabel = "Dev" | "Nightly" | "Beta";

export function resolveMobileStageLabel(appVariant: unknown): MobileStageLabel {
  // oxlint-disable-next-line t3code/no-untranslated-copy -- release channel names
  if (appVariant === "development") return "Dev";
  // oxlint-disable-next-line t3code/no-untranslated-copy -- release channel names
  if (appVariant === "preview") return "Nightly";
  // oxlint-disable-next-line t3code/no-untranslated-copy -- release channel names
  return "Beta";
}
