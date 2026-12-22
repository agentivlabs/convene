/**
 * Production application identity for Convene on macOS and Linux.
 */
export const DESKTOP_APP_IDENTITY = {
  baseName: "Convene",
  productName: "Convene",
  executableName: "convene",
  linuxPackageName: "convene",
  artifactNamePrefix: "Convene",
  bundleId: "ai.agentivlabs.convene",
  devBundleIdPrefix: "ai.agentivlabs.convene.dev",
  linuxAppId: "ai.agentivlabs.convene",
  linuxDevAppId: "ai.agentivlabs.convene.dev",
  linuxDesktopEntryName: "ai.agentivlabs.convene.desktop",
  linuxDevDesktopEntryName: "ai.agentivlabs.convene.dev.desktop",
  linuxMetainfoId: "ai.agentivlabs.convene",
  linuxMaintainer: "Agentiv Labs <sean@agentivlabs.ai>",
  protocolScheme: "convene",
  devProtocolScheme: "convene-dev",
  userDataDirName: "convene",
  devUserDataDirName: "convene-dev",
  defaultHomeDirName: ".convene",
  backendRecoveryDirName: "convene-backend-recovery",
  kdeCaptureDesktopEntryName: "ai.agentivlabs.convene.KdeCapture.desktop",
  linuxCaptureHelperSubdir: "convene",
  cliShimName: "convene",
  cliShimMarker: "Written by Convene: runs the desktop app's bundled CLI.",
  autoUpdatesDisabled: true,
} as const;

export const resolveDesktopProtocolScheme = (isDevelopment: boolean): string =>
  isDevelopment ? DESKTOP_APP_IDENTITY.devProtocolScheme : DESKTOP_APP_IDENTITY.protocolScheme;

export const resolveDesktopBundleId = (isDevelopment: boolean, devSuffix?: string): string => {
  if (!isDevelopment) {
    return DESKTOP_APP_IDENTITY.bundleId;
  }
  const normalizedSuffix = devSuffix
    ?.toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "")
    .trim();
  return normalizedSuffix
    ? `${DESKTOP_APP_IDENTITY.devBundleIdPrefix}.${normalizedSuffix}`
    : DESKTOP_APP_IDENTITY.devBundleIdPrefix;
};
