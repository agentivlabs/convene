import type { DesktopEnvironmentBootstrap } from "@t3tools/contracts";

import { OFFLINE_HTTP_BASE_URL, OFFLINE_WS_BASE_URL } from "../offlineEnvironment";

export {
  DesktopEnvironmentBootstrapIncompleteError,
  PrimaryEnvironmentDisabledError,
  PrimaryEnvironmentProtocolUnsupportedError,
  PrimaryEnvironmentUrlInvalidError,
  isLoopbackHostname,
  type PrimaryEnvironmentTarget,
} from "../../../src/environments/primary/target";

const OFFLINE_PRIMARY_TARGET = {
  source: "configured" as const,
  target: {
    httpBaseUrl: OFFLINE_HTTP_BASE_URL,
    wsBaseUrl: OFFLINE_WS_BASE_URL,
  },
};

export function readPrimaryEnvironmentTarget(
  _desktopBootstrap?: DesktopEnvironmentBootstrap | null,
) {
  return OFFLINE_PRIMARY_TARGET;
}

export function resolvePrimaryEnvironmentHttpUrl(
  pathname: string,
  searchParams?: Record<string, string>,
): string {
  const url = new URL(OFFLINE_HTTP_BASE_URL);
  url.pathname = pathname;
  if (searchParams) {
    url.search = new URLSearchParams(searchParams).toString();
  }
  return url.toString();
}
