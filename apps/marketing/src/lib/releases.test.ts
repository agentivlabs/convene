import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import {
  NoPublishedRelease,
  createLatestReleaseLoader,
  fetchLatestRelease,
  withChannel,
} from "./releases";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchLatestRelease", () => {
  it("rechecks withdrawn releases and distinguishes missing releases from invalid data", async () => {
    const release = {
      tag_name: "v0.1.18",
      html_url: "https://github.com/agentivlabs/convene/releases/tag/v0.1.18",
      assets: [],
    };
    const storage = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: storage.get.bind(storage),
      setItem: storage.set.bind(storage),
    });
    vi.stubGlobal("fetch", async () => Response.json([release]));
    await expect(fetchLatestRelease()).resolves.toEqual(release);
    for (const response of [Response.json([]), new Response(null, { status: 404 })]) {
      vi.stubGlobal("fetch", async (url: string) => {
        expect(url).toBe(
          "https://api.github.com/repos/agentivlabs/convene/releases?per_page=100&page=1",
        );
        return response;
      });
      await expect(fetchLatestRelease()).rejects.toBeInstanceOf(NoPublishedRelease);
    }
    for (const invalid of [{}, [{ tag_name: "v1.2.3", draft: "false" }]]) {
      vi.stubGlobal("fetch", async () => Response.json(invalid));
      await expect(fetchLatestRelease()).rejects.toThrow("Invalid");
    }
  });

  it("rejects a GitHub API error response instead of returning it as a release", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ message: "API rate limit exceeded" }, { status: 403 }),
    );

    await expect(fetchLatestRelease("stable")).rejects.toThrow("403");
  });
});

describe("withChannel", () => {
  it("carries the nightly channel onto a localized language link", () => {
    expect(withChannel("/fr/download", "nightly")).toBe("/fr/download?channel=nightly");
    expect(withChannel("/download", "nightly")).toBe("/download?channel=nightly");
  });

  it("drops the channel when switching back to stable", () => {
    expect(withChannel("/fr/download?channel=nightly", "stable")).toBe("/fr/download");
  });
});

describe("createLatestReleaseLoader", () => {
  it("ignores an older load's failure once a newer load for the same channel resolved", async () => {
    const release = {
      tag_name: "v0.1.13",
      html_url: "https://github.com/agentivlabs/convene/releases/tag/v0.1.13",
      published_at: "2026-12-01T00:00:00Z",
      assets: [
        {
          name: "T3-Code-0.1.13-x64.exe",
          browser_download_url:
            "https://github.com/agentivlabs/convene/releases/download/v0.1.13/T3-Code-0.1.13-x64.exe",
        },
      ],
    };
    const responses = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()];
    let call = 0;
    vi.stubGlobal("fetch", () => responses[call++]!.promise);

    const loadLatestRelease = createLatestReleaseLoader();
    const first = loadLatestRelease("stable");
    const second = loadLatestRelease("stable");
    responses[1]!.resolve(Response.json([release]));
    await expect(second).resolves.toEqual(release);
    responses[0]!.resolve(new Response("", { status: 503 }));

    await expect(first).resolves.toBeUndefined();
  });
});
