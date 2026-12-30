import { AuthOrchestrationOperateScope } from "@t3tools/contracts";
import * as Option from "effect/Option";
import { AsyncResult } from "effect/reactivity";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { releaseCheckValue } from "./environmentUpdateCheck";
import { canMaintainEnvironment, findEnvironmentUpdate } from "./environment-maintenance";

afterEach(() => vi.unstubAllGlobals());

describe("environment maintenance access", () => {
  it("requires a connected authenticated session with operate permission", () => {
    const session = {
      authenticated: true,
      auth: {
        policy: "remote-reachable" as const,
        bootstrapMethods: [],
        sessionMethods: [],
        sessionCookieName: "session",
      },
      scopes: [AuthOrchestrationOperateScope],
    };
    expect(canMaintainEnvironment(session, true)).toBe(true);
    expect(canMaintainEnvironment(session, false)).toBe(false);
    expect(canMaintainEnvironment({ ...session, authenticated: false }, true)).toBe(false);
    expect(canMaintainEnvironment({ ...session, scopes: [] }, true)).toBe(false);
    const { scopes: _, ...legacy } = session;
    expect(canMaintainEnvironment(legacy, true)).toBe(false);
    expect(canMaintainEnvironment(null, true)).toBe(false);
  });

  it.each([
    { permissions: ["environment:maintain"], expected: true },
    { permissions: ["providers:manage"], expected: false },
  ] as const)(
    "honors exact permissions over legacy scopes: $permissions",
    ({ permissions, expected }) => {
      expect(
        canMaintainEnvironment(
          {
            authenticated: true,
            auth: {
              policy: "remote-reachable",
              bootstrapMethods: [],
              sessionMethods: [],
              sessionCookieName: "session",
              serverUpdateScope: "environment:maintain",
            },
            scopes: ["orchestration:operate"],
            permissions,
          },
          true,
        ),
      ).toBe(expected);
    },
  );
});

describe("environment release checks", () => {
  const signal = new AbortController().signal;
  it("drops the previous release when a recheck starts or fails", () => {
    const previous = AsyncResult.success({ fromVersion: "1.0.0", targetVersion: "1.0.1" });
    expect(releaseCheckValue(previous)).toEqual(previous.value);
    expect(releaseCheckValue(AsyncResult.waiting(previous))).toBeNull();
    expect(
      releaseCheckValue(
        AsyncResult.fail(new Error("withdrawn"), { previousSuccess: Option.some(previous) }),
      ),
    ).toBeNull();
  });
  it("uses the Convene index for every channel, including stable when /latest redirects to HTML", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      expect(url).toBe(
        "https://api.github.com/repos/agentivlabs/convene/releases?per_page=100&page=1",
      );
      return Response.json([
        { tag_name: "v1.0.2", draft: true },
        { tag_name: "v1.0.0-preview.20260924.3" },
        { tag_name: "v1.0.0-nightly.20260924.2" },
        { tag_name: "v1.0.0" },
      ]);
    });
    expect(await findEnvironmentUpdate("0.9.0", signal)).toBe("1.0.0");
    expect(await findEnvironmentUpdate("1.0.0", signal)).toBeNull();
    expect(await findEnvironmentUpdate("1.0.0-nightly.20260923.1", signal)).toBe(
      "1.0.0-nightly.20260924.2",
    );
    expect(await findEnvironmentUpdate("1.0.0-preview.20260923.1", signal)).toBe(
      "1.0.0-preview.20260924.3",
    );
  });

  it("offers source builds for unpublished releases and reports outages separately", async () => {
    for (const response of [
      Response.json([]),
      new Response(null, { status: 404 }),
      Response.json([{ tag_name: "v1.0.0-rc.1" }]),
    ]) {
      vi.stubGlobal("fetch", async () => response);
      await expect(findEnvironmentUpdate("1.0.0", signal)).rejects.toThrow(
        "https://github.com/agentivlabs/convene#from-source",
      );
    }
    vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
    await expect(findEnvironmentUpdate("1.0.0", signal)).rejects.toThrow("503");
  });
});
