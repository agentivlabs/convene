import { expect, it } from "@effect/vitest";
import * as HostProcess from "@t3tools/shared/HostProcess";
import { ServerNpmReleaseError, type ManagedUpdatesPolicy } from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import * as TestClock from "effect/testing/TestClock";

import * as ManagedPolicy from "../policy/ManagedPolicy.ts";
import * as NpmRelease from "./npmRelease.ts";

function makeService(response: (url: string) => Response, updates?: ManagedUpdatesPolicy) {
  const policy = ManagedPolicy.layerTest(
    updates === undefined
      ? undefined
      : {
          schemaVersion: 1,
          organization: "Example Corp",
          limits: { updates },
        },
  );
  return NpmRelease.make().pipe(
    Effect.provide(policy),
    Effect.provideService(
      HttpClient.HttpClient,
      HttpClient.make((request) => {
        if (!updates?.feedUrl)
          expect(request.url).toBe(
            "https://api.github.com/repos/agentivlabs/convene/releases?per_page=100&page=1",
          );
        expect(request.headers.authorization).toBeUndefined();
        return Effect.succeed(HttpClientResponse.fromWeb(request, response(request.url)));
      }),
    ),
  );
}

it.effect(
  "resolves published Convene tracks and pins without inferring a migration from a tag",
  () =>
    Effect.gen(function* () {
      const version = "0.1.5-nightly.20261030.1";
      let calls = 0;
      const service = yield* makeService(() => {
        calls++;
        return Response.json([
          { tag_name: "v1.2.4", draft: true },
          { tag_name: `v${version}`, prerelease: true },
          { tag_name: "v1.2.3", t3code: { databaseMigration: 42 } },
        ]);
      });
      expect(yield* service.get({ spec: "latest" })).toEqual({ version: "1.2.3" });
      expect(yield* service.get({ spec: "latest" })).toEqual({ version: "1.2.3" });
      expect(calls).toBe(1);
      yield* TestClock.adjust("1 minute");
      expect(yield* service.get({ spec: "latest" })).toEqual({ version: "1.2.3" });
      expect(calls).toBe(2);
      expect(yield* service.get({ spec: "nightly" })).toEqual({ version });
      expect(yield* service.get({ spec: version })).toEqual({ version });
      expect(yield* service.get({ spec: "1.2.4" })).toBeNull();
      expect(yield* service.get({ spec: "1.2.2" })).toBeNull();
      expect(yield* service.get({ spec: "--registry=untrusted" }).pipe(Effect.flip)).toBeInstanceOf(
        ServerNpmReleaseError,
      );
      expect(calls).toBe(6);
    }),
);

it.effect("distinguishes no published release from failures and malformed replies", () =>
  Effect.gen(function* () {
    for (const response of [Response.json([]), new Response(null, { status: 404 })]) {
      const service = yield* makeService(() => response);
      expect(yield* service.get({ spec: "latest" })).toBeNull();
    }
    for (const response of [
      new Response("sensitive", { status: 503 }),
      new Response("<html>sensitive</html>"),
      Response.json([{ tag_name: null }]),
    ]) {
      const service = yield* makeService(() => response);
      const error = yield* service.get({ spec: "latest" }).pipe(Effect.flip);
      expect(error).toBeInstanceOf(ServerNpmReleaseError);
      expect(error.message).not.toContain("sensitive");
    }
  }),
);

it.effect("refuses managed release checks before using the index", () =>
  Effect.gen(function* () {
    let calls = 0;
    const response = () => {
      calls++;
      return Response.json([{ tag_name: "v1.2.3" }]);
    };
    const off = yield* makeService(response, { mode: "off" });
    const stable = yield* makeService(response, { mode: "auto", allowNightly: false });
    for (const spec of [
      "latest",
      "1.2.3",
      "nightly",
      "1.2.3-nightly.20261030.1",
      "1.2.3-preview.20261030.1",
      "1.2.3-rc.1",
    ]) {
      expect((yield* off.get({ spec }).pipe(Effect.flip)).reason).toContain("Example Corp");
      if (spec !== "latest" && spec !== "1.2.3") {
        expect((yield* stable.get({ spec }).pipe(Effect.flip)).reason).toContain("Example Corp");
      }
    }
    expect(calls).toBe(0);
    expect(yield* stable.get({ spec: "latest" })).toEqual({ version: "1.2.3" });
    expect(yield* stable.get({ spec: "1.2.3" })).toEqual({ version: "1.2.3" });
    expect(calls).toBe(2);
  }),
);

it.effect("uses the managed feed and checksums for permitted tracks and pins", () =>
  Effect.gen(function* () {
    const requests: string[] = [];
    const feedUrl = "https://example.org/releases/";
    const service = yield* makeService(
      (url) => {
        requests.push(url);
        return new Response(
          url.endsWith(".yml") ? "version: 1.2.4" : `${"a".repeat(64)}  t3-1.2.3-linux-x64.tar.gz`,
        );
      },
      { mode: "auto", feedUrl },
    );
    expect(yield* service.get({ spec: "latest" })).toEqual({ version: "1.2.4" });
    expect(yield* service.get({ spec: "1.2.3" })).toEqual({ version: "1.2.3" });
    expect(requests).toEqual([feedUrl + "latest-linux.yml", feedUrl + "v1.2.3/SHA256SUMS"]);
  }).pipe(
    Effect.provideService(HostProcess.Platform, "linux"),
    Effect.provideService(HostProcess.Architecture, "x64"),
  ),
);
