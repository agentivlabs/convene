import { RegistryProvider } from "@effect/atom-react";
import {
  BearerConnectionProfile,
  BearerConnectionTarget,
  type PreparedConnection,
  PrimaryConnectionTarget,
  SshConnectionProfile,
  SshConnectionTarget,
} from "@t3tools/client-runtime/connection";
import {
  buildFleetGraph,
  type FleetEnvironmentInput,
  fleetEnvironmentNodeId,
  fleetStacks,
} from "@t3tools/client-runtime/environments-map";
import { EnvironmentId, type PeerLinkSummary } from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";
import * as Option from "effect/Option";
import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";

import "~/index.css";
import type { EnvironmentPresentation } from "~/state/environments";
import { render } from "../../../test/render";
import { EnvironmentsMap } from "./EnvironmentsMap";
import { FleetDetails } from "./EnvironmentsMapDetails";

const mapTestState = vi.hoisted(() => ({
  environments: null as EnvironmentPresentation[] | null,
  preparedByEnvironmentId: new Map<EnvironmentId, PreparedConnection>(),
}));

vi.mock("../chat/GlobalVoiceInputIndicator", () => ({ GlobalVoiceInputIndicator: () => null }));
// One linked machine on the map, so a search can reach a node that is not this browser.
vi.mock(import("../../state/environments"), async (original) => {
  const emptyRelayMachines = new Map();
  return {
    ...(await original()),
    useEnvironments: () => ({
      isReady: true,
      networkStatus: "online" as const,
      environments: mapTestState.environments ?? [
        {
          environmentId: EnvironmentId.make("desk"),
          label: "Desk",
          displayUrl: "http://localhost:12345",
          relayManaged: false,
          pinned: false,
          entry: {
            target: new PrimaryConnectionTarget({
              environmentId: EnvironmentId.make("desk"),
              label: "Desk",
              httpBaseUrl: "http://localhost:12345",
              wsBaseUrl: "ws://localhost:12345/ws",
            }),
            profile: Option.none(),
            enabled: true,
          },
          connection: { phase: "connected", error: null, traceId: null },
          refusedRouteIds: [],
          serverConfig: null,
        },
      ],
      presentationById: new Map(),
    }),
    useRelayEnvironmentDiscovery: (() => ({
      listed: true,
      refreshing: false,
      offline: false,
      error: Option.none(),
      environments: emptyRelayMachines,
    })) as never,
    useRetainedRelayEnvironments: () => emptyRelayMachines,
  };
});
vi.mock(import("../../state/session"), async (original) => {
  const actual = await original();
  const { Atom } = await import("effect/reactivity");
  const OptionModule = await import("effect/Option");
  const emptyScope = new Set<EnvironmentId>();
  return {
    ...actual,
    useEnvironmentsWithScope: () => emptyScope,
    preparedConnectionsAtom: Atom.family((key: string) =>
      Atom.make(() =>
        key === ""
          ? []
          : (key.split("\n") as EnvironmentId[]).map((id) =>
              OptionModule.fromNullishOr(mapTestState.preparedByEnvironmentId.get(id)),
            ),
      ),
    ),
  };
});

const linkedAt = DateTime.makeUnsafe("2026-11-19T12:00:00.000Z");
const hubLinks: ReadonlyArray<PeerLinkSummary> = Array.from({ length: 10 }, (_, index) => ({
  environmentId: EnvironmentId.make(`vm-${index + 1}`),
  label: `vm-${index + 1}`,
  urls: [],
  access: "approval-required",
  linkedAt,
  expiresAt: DateTime.makeUnsafe("2027-01-01T00:00:00.000Z"),
  lastReachedAt: null,
  lastError: null,
  status: "reachable",
}));
const hub: FleetEnvironmentInput = {
  environmentId: EnvironmentId.make("hub"),
  label: "hub",
  machine: "server",
  phase: "connected",
  enabled: true,
  routes: [],
  activeRouteId: null,
  refusedRouteIds: [],
  offersLinks: true,
  canWriteAccess: true,
  hasLinkAddress: true,
  outgoing: { state: "loaded", links: hubLinks },
};

function makeConnectedPrimaryEnvironment(input: {
  readonly environmentId: EnvironmentId;
  readonly label: string;
  readonly httpBaseUrl: string;
}): {
  readonly presentation: EnvironmentPresentation;
  readonly prepared: readonly [EnvironmentId, PreparedConnection];
} {
  const wsBaseUrl = input.httpBaseUrl.replace(/^http/, "ws");
  const target = new PrimaryConnectionTarget({
    environmentId: input.environmentId,
    label: input.label,
    httpBaseUrl: input.httpBaseUrl,
    wsBaseUrl,
  });
  return {
    presentation: {
      environmentId: input.environmentId,
      label: input.label,
      displayUrl: input.httpBaseUrl,
      relayManaged: false,
      pinned: false,
      entry: {
        target,
        profile: Option.none(),
        enabled: true,
      },
      connection: { phase: "connected", error: null, traceId: null },
      refusedRouteIds: [],
      serverConfig: null,
    },
    prepared: [
      input.environmentId,
      {
        environmentId: input.environmentId,
        label: input.label,
        httpBaseUrl: input.httpBaseUrl,
        socketUrl: wsBaseUrl,
        httpAuthorization: null,
        target,
      },
    ],
  };
}

function makeConnectedRemoteEnvironment(input: {
  readonly environmentId: EnvironmentId;
  readonly label: string;
  readonly connectionId: string;
  readonly ssh?: boolean;
  readonly httpBaseUrl: string;
}): {
  readonly presentation: EnvironmentPresentation;
  readonly prepared: readonly [EnvironmentId, PreparedConnection];
} {
  const wsBaseUrl = input.httpBaseUrl.replace(/^http/, "ws");
  const identity = {
    environmentId: input.environmentId,
    label: input.label,
    connectionId: input.connectionId,
  };
  const target = input.ssh
    ? new SshConnectionTarget(identity)
    : new BearerConnectionTarget(identity);
  const profile = input.ssh
    ? new SshConnectionProfile({
        ...identity,
        target: { alias: "dev1", hostname: "dev1.example.test", username: null, port: null },
      })
    : new BearerConnectionProfile({ ...identity, httpBaseUrl: input.httpBaseUrl, wsBaseUrl });
  return {
    presentation: {
      environmentId: input.environmentId,
      label: input.label,
      displayUrl: input.httpBaseUrl,
      relayManaged: false,
      pinned: false,
      entry: {
        target,
        profile: Option.some(profile),
        enabled: true,
      },
      connection: { phase: "connected", error: null, traceId: null },
      refusedRouteIds: [],
      serverConfig: null,
    },
    prepared: [
      input.environmentId,
      {
        environmentId: input.environmentId,
        label: input.label,
        httpBaseUrl: input.httpBaseUrl,
        socketUrl: wsBaseUrl,
        httpAuthorization: null,
        target,
      },
    ],
  };
}

function withMapState(input: {
  readonly environments: ReadonlyArray<{
    readonly presentation: EnvironmentPresentation;
    readonly prepared: readonly [EnvironmentId, PreparedConnection];
  }>;
}): Disposable {
  const previousEnvironments = mapTestState.environments;
  const previousPrepared = mapTestState.preparedByEnvironmentId;
  mapTestState.environments = input.environments.map((entry) => entry.presentation);
  mapTestState.preparedByEnvironmentId = new Map(input.environments.map((entry) => entry.prepared));
  return {
    [Symbol.dispose]() {
      mapTestState.environments = previousEnvironments;
      mapTestState.preparedByEnvironmentId = previousPrepared;
    },
  };
}

function activeRoutePillLabels(container: HTMLElement): ReadonlyArray<string> {
  return Array.from(
    container.querySelectorAll<HTMLSpanElement>("[data-fleet-scene] span[aria-hidden]"),
  )
    .filter((element) => element.className.includes("border-success/70"))
    .map((element) => element.textContent?.trim() ?? "");
}

function renderEnvironmentsMap() {
  const container = document.createElement("div");
  container.style.width = "960px";
  return render(
    <RegistryProvider>
      <EnvironmentsMap
        renderSavedEnvironment={() => null}
        renderConnectMachine={() => null}
        onAddEnvironment={() => {}}
      />
    </RegistryProvider>,
    { container },
  );
}

describe("EnvironmentsMap", () => {
  it("adds a machine known only through a link as that machine, at its address", async () => {
    const vm = EnvironmentId.make("vm-1");
    const graph = buildFleetGraph({
      clientLabel: "This browser",
      environments: [
        {
          ...hub,
          outgoing: {
            state: "loaded",
            links: [{ ...hubLinks[0]!, urls: ["https://vm.example.ts.net"] }],
          },
        },
      ],
      connectMachines: [],
      now: linkedAt,
    });
    const onAddEnvironment = vi.fn();
    await using _screen = await render(
      <FleetDetails
        graph={graph}
        stacks={fleetStacks(graph, new Set())}
        environments={[]}
        connectProblem={null}
        selection={{ kind: "node", id: fleetEnvironmentNodeId(vm) }}
        found={null}
        onSelect={() => {}}
        onLinkFrom={() => {}}
        onLinkBack={() => {}}
        onToggleStack={() => {}}
        renderSavedEnvironment={() => null}
        renderConnectMachine={() => null}
        onAddEnvironment={onAddEnvironment}
      />,
    );

    await page.getByRole("button", { name: "Add environment" }).click();

    // The pairing code goes only to an address that still answers as this machine.
    expect(onAddEnvironment).toHaveBeenCalledWith({
      environmentId: vm,
      label: "vm-1",
      host: "https://vm.example.ts.net",
    });
  });

  it("renders SSH for a native SSH route forwarded to loopback", async () => {
    const localId = EnvironmentId.make("env-local");
    const remoteId = EnvironmentId.make("env-remote");
    using _mapState = withMapState({
      environments: [
        makeConnectedPrimaryEnvironment({
          environmentId: localId,
          label: "Local Mac",
          httpBaseUrl: "http://127.0.0.1:3773",
        }),
        makeConnectedRemoteEnvironment({
          environmentId: remoteId,
          label: "Dev1",
          connectionId: "conn-remote",
          ssh: true,
          httpBaseUrl: "http://127.0.0.1:3873/",
        }),
      ],
    });

    await using screen = await renderEnvironmentsMap();

    await expect
      .element(screen.getByRole("button", { name: /Local Mac.*This device: In use/ }))
      .toBeVisible();
    await expect.element(screen.getByRole("button", { name: /Dev1.*SSH: In use/ })).toBeVisible();
    await vi.waitFor(() =>
      expect(activeRoutePillLabels(screen.container)).toEqual(["This device", "SSH"]),
    );
  });

  it("keeps direct loopback bearer routes labeled This device", async () => {
    const localId = EnvironmentId.make("env-local");
    const remoteId = EnvironmentId.make("env-remote");
    using _mapState = withMapState({
      environments: [
        makeConnectedPrimaryEnvironment({
          environmentId: localId,
          label: "Local Mac",
          httpBaseUrl: "http://127.0.0.1:3773",
        }),
        makeConnectedRemoteEnvironment({
          environmentId: remoteId,
          label: "Dev1",
          connectionId: "conn-remote",
          httpBaseUrl: "http://127.0.0.1:3873/",
        }),
      ],
    });

    await using screen = await renderEnvironmentsMap();

    await expect
      .element(screen.getByRole("button", { name: /Local Mac.*This device: In use/ }))
      .toBeVisible();
    await expect
      .element(screen.getByRole("button", { name: /Dev1.*This device: In use/ }))
      .toBeVisible();
    await vi.waitFor(() =>
      expect(activeRoutePillLabels(screen.container)).toEqual(["This device", "This device"]),
    );
    expect(screen.getByText("SSH", { exact: true }).query()).toBeNull();
  });
});
