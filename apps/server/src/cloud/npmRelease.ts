import {
  ServerNpmReleaseError,
  ServerNpmReleaseInput,
  type ServerNpmRelease,
} from "@t3tools/contracts";
import {
  CliReleaseIndex,
  cliArchivePlatformKey,
  cliReleaseChannelOf,
  cliReleaseIndexPageUrl,
  newestCliReleaseVersion,
} from "@t3tools/shared/cliRelease";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Cache from "effect/Cache";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { HttpClient, HttpClientResponse } from "effect/http";

import { resolveMirrorVersion } from "../cli/update.ts";
import * as ManagedPolicy from "../policy/ManagedPolicy.ts";
import { managedUpdateMirror, managedUpdateRefusal } from "../policy/managedUpdates.ts";
import { isUnpublishedRelease, publishedArchive } from "./pinnedRuntime.ts";

const decodeInput = Schema.decodeUnknownEffect(ServerNpmReleaseInput);

export class NpmRelease extends Context.Service<
  NpmRelease,
  {
    readonly get: (
      input: ServerNpmReleaseInput,
    ) => Effect.Effect<ServerNpmRelease | null, ServerNpmReleaseError>;
  }
>()("t3/cloud/npmRelease") {}

// Keep the existing RPC shape. GitHub tags carry no database migration guarantee, so
// leave it absent and let track switches refuse an unverified crossing.
export const make = Effect.fn("NpmRelease.make")(function* () {
  const http = yield* HttpClient.HttpClient;
  const policy = yield* ManagedPolicy.ManagedPolicy;
  const mirror = managedUpdateMirror(policy.document);
  const unavailable = new ServerNpmReleaseError({
    reason: "Could not read the Convene release index.",
  });
  const cache = yield* Cache.make({
    capacity: 32,
    timeToLive: Duration.minutes(1),
    lookup: Effect.fn("NpmRelease.lookup")(
      function* (spec: string) {
        if (mirror !== undefined) {
          if (spec === "latest" || spec === "nightly") {
            const version = yield* resolveMirrorVersion(
              mirror,
              spec === "latest" ? "stable" : "nightly",
            );
            return { version };
          }
          const platform = cliArchivePlatformKey(
            yield* HostProcess.Platform,
            yield* HostProcess.Architecture,
          );
          if (platform === undefined) return null;
          return yield* publishedArchive(
            { version: spec, releaseBaseUrl: mirror.feedUrl, httpClient: http },
            platform,
          ).pipe(
            Effect.as({ version: spec }),
            Effect.catchIf(isUnpublishedRelease, () => Effect.succeed(null)),
          );
        }
        for (let page = 1; page <= 10; page++) {
          const response = yield* http.get(cliReleaseIndexPageUrl(page));
          if (response.status === 404) return null;
          if (response.status !== 200) return yield* unavailable;
          const releases = yield* HttpClientResponse.schemaBodyJson(CliReleaseIndex)(response);
          const version =
            spec === "latest" || spec === "nightly"
              ? newestCliReleaseVersion(releases, spec === "latest" ? "stable" : "nightly")
              : releases.some((release) => !release.draft && release.tag_name === `v${spec}`)
                ? spec
                : undefined;
          if (version !== undefined) return { version };
          if (releases.length < 100) return null;
        }
        return null;
      },
      Effect.timeout(Duration.seconds(15)),
      Effect.mapError(() => unavailable),
    ),
  });
  return NpmRelease.of({
    get: Effect.fn("NpmRelease.get")(function* (input) {
      const { spec } = yield* decodeInput(input).pipe(
        Effect.mapError(
          // oxlint-disable-next-line t3code/require-error-cause -- RPC wire error with no cause field; the reason already names the invalid input
          () => new ServerNpmReleaseError({ reason: "Invalid release version or track." }),
        ),
      );
      const channel = spec === "nightly" ? "nightly" : cliReleaseChannelOf(spec);
      // The RPC also accepts arbitrary prerelease pins that the public index never lists.
      const reason = managedUpdateRefusal(
        policy.document,
        channel === "stable" && spec.includes("-") ? "preview" : channel,
      );
      if (reason !== undefined) return yield* new ServerNpmReleaseError({ reason });
      return yield* Cache.get(cache, spec);
    }),
  });
});

export const layer = Layer.effect(NpmRelease, make());
