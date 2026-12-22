import { assert, describe, it } from "@effect/vitest";
import { buildRemoteLaunchScript } from "@t3tools/ssh/tunnel";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import * as DesktopConfig from "../app/DesktopConfig.ts";
import { resolveDesktopSshCliRunner } from "./DesktopSshEnvironment.ts";

describe("Desktop SSH runtime", () => {
  it.effect(
    "uses the installed remote Convene unless development explicitly selects a checkout",
    () =>
      Effect.gen(function* () {
        const { devRemoteServerEntryPath } = yield* DesktopConfig.DesktopConfig;
        const packaged = buildRemoteLaunchScript(
          resolveDesktopSshCliRunner({ isDevelopment: false, devRemoteServerEntryPath }),
        );
        assert.include(packaged, "$HOME/.convene");
        assert.include(packaged, "run_cli convene");
        assert.notInclude(packaged, "/src/bin.ts");
        assert.notInclude(packaged, "pingdotgg");
        assert.equal(
          resolveDesktopSshCliRunner({ isDevelopment: true, devRemoteServerEntryPath })
            .nodeScriptPath,
          "/convene/src/bin.ts",
        );
        assert.deepEqual(
          resolveDesktopSshCliRunner({
            isDevelopment: true,
            devRemoteServerEntryPath: Option.none(),
          }),
          {},
        );
      }).pipe(
        Effect.provide(
          DesktopConfig.layerTest({
            CONVENE_DEV_REMOTE_SERVER_ENTRY_PATH: "/convene/src/bin.ts",
            T3CODE_DEV_REMOTE_T3_SERVER_ENTRY_PATH: "/other/src/bin.ts",
          }),
        ),
      ),
  );
});
