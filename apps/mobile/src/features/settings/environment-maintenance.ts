import {
  AuthEnvironmentMaintainScope,
  sessionGrantsScope,
  type AuthSessionState,
  type ServerProvider,
} from "@t3tools/contracts";
import {
  CliReleaseIndex,
  CONVENE_SOURCE_URL,
  cliReleaseChannelOf,
  cliReleaseIndexPageUrl,
  newestCliReleaseVersion,
} from "@t3tools/shared/cliRelease";
import { compareSemverVersions } from "@t3tools/shared/semver";
import { getMessages, msg } from "gt-react-native";
import * as Schema from "effect/Schema";

export function canMaintainEnvironment(session: AuthSessionState | null, connected: boolean) {
  return (
    connected &&
    session?.authenticated === true &&
    sessionGrantsScope(session, AuthEnvironmentMaintainScope)
  );
}

export { supportsConveneServerUpdate as supportsEnvironmentUpdate } from "@t3tools/contracts";

export function canUpdateEnvironmentProvider(provider: ServerProvider) {
  const compatibility = provider.compatibilityAdvisory?.latestVersionStatus;
  return (
    provider.installed &&
    provider.availability !== "unavailable" &&
    provider.versionAdvisory?.status === "behind_latest" &&
    provider.versionAdvisory.canUpdate &&
    provider.versionAdvisory.latestVersion !== null &&
    compatibility !== "broken" &&
    compatibility !== "unsupported" &&
    provider.updateState?.status !== "running" &&
    provider.updateState?.status !== "queued"
  );
}

const decodeReleases = Schema.decodeUnknownSync(CliReleaseIndex);

export async function findEnvironmentUpdate(currentVersion: string, signal: AbortSignal) {
  const channel = cliReleaseChannelOf(currentVersion);
  for (let page = 1; page <= 10; page++) {
    const response = await fetch(cliReleaseIndexPageUrl(page), {
      signal,
      headers: { Accept: "application/vnd.github+json" },
    });
    if (response.status === 404) break;
    if (!response.ok) {
      throw new Error(
        (await getMessages())(
          msg`Could not check releases (${{ status: response.status }}). Try again.`,
        ),
      );
    }
    const releases = decodeReleases(await response.json());
    const version = newestCliReleaseVersion(releases, channel);
    if (version !== undefined)
      return compareSemverVersions(version, currentVersion) > 0 ? version : null;
    if (releases.length < 100) break;
  }
  throw new Error(
    (await getMessages())(
      msg`No matching Convene release has been published. Build from source at ${{ url: CONVENE_SOURCE_URL }}`,
    ),
  );
}
