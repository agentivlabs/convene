const REPO = "agentivlabs/convene";
export const SOURCE_URL = `https://github.com/${REPO}#from-source`;

export const RELEASES_URL = `https://github.com/${REPO}/releases`;
export const NIGHTLY_RELEASES_URL = `${RELEASES_URL}?q=nightly&expanded=true`;

export class NoPublishedRelease extends Error {}

export type ReleaseChannel = "stable" | "nightly";

export function withChannel(href: string, channel: ReleaseChannel): string {
  const url = new URL(href, "https://example.invalid");
  if (channel === "nightly") url.searchParams.set("channel", "nightly");
  else url.searchParams.delete("channel");
  return `${url.pathname}${url.search}${url.hash}`;
}

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
}

export interface Release {
  tag_name: string;
  html_url: string;
  published_at: string;
  assets: ReleaseAsset[];
}

function releasePattern(channel: ReleaseChannel) {
  return channel === "stable" ? /^v\d+\.\d+\.\d+$/ : /^v\d+\.\d+\.\d+-nightly\.\d{8}\.\d+$/;
}

function validRelease(release: Release, channel: ReleaseChannel) {
  return (
    releasePattern(channel).test(release.tag_name) &&
    release.html_url === `${RELEASES_URL}/tag/${release.tag_name}` &&
    Array.isArray(release.assets) &&
    release.assets.every(
      (asset) =>
        typeof asset.name === "string" &&
        typeof asset.browser_download_url === "string" &&
        asset.browser_download_url.startsWith(`${RELEASES_URL}/download/${release.tag_name}/`),
    )
  );
}

export async function fetchLatestRelease(channel: ReleaseChannel = "stable"): Promise<Release> {
  const pattern = releasePattern(channel);
  for (let page = 1; page <= 10; page++) {
    const response = await fetch(
      `https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`,
    );
    if (response.status === 404) break;
    if (!response.ok) throw new Error(`GitHub API responded ${response.status}`);
    const list = await response.json();
    if (
      !Array.isArray(list) ||
      list.some(
        (item) =>
          typeof item?.tag_name !== "string" ||
          !item.tag_name ||
          (item.draft !== undefined && typeof item.draft !== "boolean") ||
          (item.prerelease !== undefined && typeof item.prerelease !== "boolean"),
      )
    ) {
      throw new Error("Invalid Convene release index");
    }
    const release = list.find(
      (item) =>
        !item.draft && (channel !== "stable" || !item.prerelease) && pattern.test(item.tag_name),
    );
    if (release) {
      if (!validRelease(release, channel)) throw new Error("Invalid Convene release assets");
      return release;
    }
    if (list.length < 100) break;
  }
  throw new NoPublishedRelease();
}

// A load superseded by a newer one resolves undefined, even for the same channel.
export function createLatestReleaseLoader() {
  let latest = 0;
  return async (channel: ReleaseChannel): Promise<Release | undefined> => {
    const load = ++latest;
    try {
      const release = await fetchLatestRelease(channel);
      return load === latest ? release : undefined;
    } catch (error) {
      if (load === latest) throw error;
    }
  };
}
