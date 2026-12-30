import { createRuntimeCommand } from "@t3tools/client-runtime/state/runtime";
import {
  CliReleaseIndex,
  CONVENE_SOURCE_URL,
  cliReleaseIndexPageUrl,
} from "@t3tools/shared/cliRelease";
import * as Effect from "effect/Effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import * as Schema from "effect/Schema";
import { msg } from "gt-i18n";

import { connectionAtomRuntime } from "../../connection/runtime.ts";
import { m } from "../../i18n/messages.ts";
import { newerRelease } from "./environmentUpdate.logic.ts";

export class ReleaseNotFoundError extends Schema.TaggedError<ReleaseNotFoundError>()(
  "ReleaseNotFoundError",
  {},
) {
  override get message() {
    return m(
      msg`No matching Convene release has been published. Build from source at ${{ url: CONVENE_SOURCE_URL }}`,
    );
  }
}

const findEnvironmentUpdate = Effect.fn("NitroSettings.findEnvironmentUpdate")(function* (
  currentVersion: string,
) {
  for (let page = 1; page <= 10; page++) {
    const response = yield* HttpClient.get(cliReleaseIndexPageUrl(page), {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (response.status === 404) break;
    const releases = yield* HttpClientResponse.filterStatusOk(response).pipe(
      Effect.flatMap(HttpClientResponse.schemaBodyJson(CliReleaseIndex)),
    );
    const result = newerRelease(currentVersion, releases);
    if (result !== undefined) return result;
    if (releases.length < 100) break;
  }
  return yield* new ReleaseNotFoundError();
});

export const checkEnvironmentUpdate = createRuntimeCommand(connectionAtomRuntime, {
  label: "nitro:settings:check-environment-update",
  concurrency: { mode: "singleFlight", key: (version: string) => version },
  execute: (currentVersion: string) =>
    findEnvironmentUpdate(currentVersion).pipe(Effect.timeout("20 seconds")),
});
