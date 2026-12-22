import { EnvironmentId, ProviderInstanceId } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { readCodexAuthHandoff } from "./codexAuthHandoff.ts";
import {
  DESKTOP_APP_IDENTITY,
  resolveDesktopBundleId,
  resolveDesktopProtocolScheme,
} from "./desktopAppIdentity.ts";
import { promptLinkAppPath } from "./promptLinks.ts";
import { providerAuthReturnUrl } from "./providerAuthReturnUrl.ts";
import { readPairingAppLink } from "./remote.ts";

describe("desktopAppIdentity", () => {
  it("defines distinct local-test Convene identifiers that do not collide with T3 Code", () => {
    expect(DESKTOP_APP_IDENTITY.baseName).toBe("Convene");
    expect(DESKTOP_APP_IDENTITY.productName).toBe("Convene");
    expect(DESKTOP_APP_IDENTITY.executableName).toBe("convene");
    expect(DESKTOP_APP_IDENTITY.linuxPackageName).toBe("convene");
    expect(DESKTOP_APP_IDENTITY.bundleId).toBe("ai.agentivlabs.convene");
    expect(DESKTOP_APP_IDENTITY.linuxAppId).toBe("ai.agentivlabs.convene");
    expect(DESKTOP_APP_IDENTITY.linuxDesktopEntryName).toBe("ai.agentivlabs.convene.desktop");
    expect(DESKTOP_APP_IDENTITY.linuxDevDesktopEntryName).toBe(
      "ai.agentivlabs.convene.dev.desktop",
    );
    expect(DESKTOP_APP_IDENTITY.linuxMetainfoId).toBe("ai.agentivlabs.convene");
    expect(DESKTOP_APP_IDENTITY.userDataDirName).toBe("convene");
    expect(DESKTOP_APP_IDENTITY.devUserDataDirName).toBe("convene-dev");
    expect(DESKTOP_APP_IDENTITY.defaultHomeDirName).toBe(".convene");
    expect(DESKTOP_APP_IDENTITY.cliShimName).toBe("convene");
    expect(DESKTOP_APP_IDENTITY.cliShimMarker).toContain("Convene");
    expect(DESKTOP_APP_IDENTITY.autoUpdatesDisabled).toBe(true);

    expect(DESKTOP_APP_IDENTITY.bundleId).not.toContain("t3tools");
    expect(DESKTOP_APP_IDENTITY.linuxDesktopEntryName).not.toContain("t3tools");
    expect(DESKTOP_APP_IDENTITY.defaultHomeDirName).not.toBe(".t3");
    expect(DESKTOP_APP_IDENTITY.userDataDirName).not.toContain("t3code");
    expect(DESKTOP_APP_IDENTITY.cliShimName).not.toBe("t3");
    expect(DESKTOP_APP_IDENTITY.cliShimMarker).not.toContain("T3 Code");
  });

  it("resolves distinct protocol schemes and bundle IDs for production and development", () => {
    expect(resolveDesktopProtocolScheme(false)).toBe("convene");
    expect(resolveDesktopProtocolScheme(true)).toBe("convene-dev");

    expect(resolveDesktopBundleId(false, "my-worktree")).toBe("ai.agentivlabs.convene");
    expect(resolveDesktopBundleId(true, "convene-App_Identity")).toBe(
      "ai.agentivlabs.convene.dev.conveneappidentity",
    );
    expect(resolveDesktopBundleId(true)).toBe("ai.agentivlabs.convene.dev");
  });

  it("accepts Convene protocol schemes in shared link and auth return helpers", () => {
    expect(providerAuthReturnUrl("convene://app/settings/providers?instanceId=work")).toBe(
      "convene://app/settings/providers?instanceId=work",
    );
    expect(providerAuthReturnUrl("convene-dev://app/welcome#agents:local")).toBe(
      "convene-dev://app/welcome#agents:local",
    );
    expect(promptLinkAppPath("convene://new?prompt=hello")).toBe("/new?prompt=hello");
    expect(promptLinkAppPath("convene-dev://threads/env-1/thread-1")).toBe("/env-1/thread-1");
    expect(
      readPairingAppLink("convene://pair?pairingUrl=https%3A%2F%2Fexample.com%2F%23token%3D1"),
    ).toBe("https://example.com/#token=1");

    const request = {
      authorizationUrl:
        "https://auth.openai.com/api/accounts/authorize?client_id=dynamic_agent_client&response_type=code&redirect_uri=http%3A%2F%2F127.0.0.1%3A54213%2Fauth%2Fcallback&state=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&code_challenge_method=S256&code_challenge=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      returnUrl: "convene://app/welcome#agents:local",
      environmentId: EnvironmentId.make("local"),
      instanceId: ProviderInstanceId.make("codex-1"),
      flowId: "flow-1",
    };
    const handoffUrl = new URL("convene://auth/codex");
    handoffUrl.searchParams.set("request", JSON.stringify(request));
    expect(readCodexAuthHandoff(handoffUrl.toString(), false)).toEqual(request);
    expect(readCodexAuthHandoff(handoffUrl.toString(), true)).toBeUndefined();
  });
});
