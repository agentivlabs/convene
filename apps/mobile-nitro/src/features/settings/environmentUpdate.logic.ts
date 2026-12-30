import {
  type CliReleaseIndex,
  cliReleaseChannelOf,
  newestCliReleaseVersion,
} from "@t3tools/shared/cliRelease";
import { compareSemverVersions } from "@t3tools/shared/semver";

/** The newest release on `currentVersion`'s channel when newer; null when current; undefined when none is listed. */
export function newerRelease(
  currentVersion: string,
  releases: typeof CliReleaseIndex.Type,
): string | null | undefined {
  const version = newestCliReleaseVersion(releases, cliReleaseChannelOf(currentVersion));
  if (version === undefined) return undefined;
  return compareSemverVersions(version, currentVersion) > 0 ? version : null;
}
