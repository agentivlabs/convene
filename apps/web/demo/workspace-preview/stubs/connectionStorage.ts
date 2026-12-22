import { TokenStore } from "@t3tools/client-runtime/authorization";
import {
  CredentialStore,
  ProfileStore,
  PullRequestRoutingPermissions,
} from "@t3tools/client-runtime/connection";
import {
  EMPTY_CONNECTION_CATALOG_DOCUMENT,
  Persistence,
  ThreadTriageOutboxStore,
  forgetRemovedConnectionsInCatalog,
  lastConnectedRoutesFromCatalog,
  makeThreadTriageOutboxStore,
  putRemoteDpopTokenInCatalog,
  registerConnectionInCatalog,
  removeCatalogValue,
  removeConnectionFromCatalog,
  replaceCatalogValue,
  setConnectionEnabledInCatalog,
  setConnectionPinnedInCatalog,
  setLastConnectedRouteInCatalog,
  setRoutesInCatalog,
  type ConnectionCatalogDocument,
} from "@t3tools/client-runtime/platform";
import { EnvironmentQueryStore } from "@t3tools/client-runtime/state/query-persistence";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";

export const layer = Layer.effectContext(
  Effect.gen(function* () {
    const catalogRef = yield* Ref.make<ConnectionCatalogDocument>(
      EMPTY_CONNECTION_CATALOG_DOCUMENT,
    );
    const updateCatalog = (
      transform: (document: ConnectionCatalogDocument) => ConnectionCatalogDocument,
    ) => Ref.update(catalogRef, transform);

    let triageRaw: string | null = null;
    const triageOutboxStore = makeThreadTriageOutboxStore((next) =>
      Effect.sync(() => {
        const updated = next(triageRaw);
        if (updated !== null) triageRaw = updated;
      }),
    );

    const targetStore = Persistence.ConnectionTargetStore.of({
      list: Ref.get(catalogRef).pipe(Effect.map((document) => document.targets)),
      listDisabled: Ref.get(catalogRef).pipe(
        Effect.map((document) => document.disabledEnvironmentIds),
      ),
      listRemoved: Ref.get(catalogRef).pipe(
        Effect.map((document) => document.removedEnvironmentIds ?? []),
      ),
      listPinned: Ref.get(catalogRef).pipe(Effect.map((document) => document.pinnedEnvironmentIds)),
      listLastConnectedRoutes: Ref.get(catalogRef).pipe(Effect.map(lastConnectedRoutesFromCatalog)),
    });

    const registrationStore = Persistence.ConnectionRegistrationStore.of({
      register: (registration, routes) =>
        updateCatalog((document) => registerConnectionInCatalog(document, registration, routes)),
      setRoutes: (environmentId, routes) =>
        updateCatalog((document) => setRoutesInCatalog(document, environmentId, routes)),
      remove: (environmentId, options) =>
        updateCatalog((document) => removeConnectionFromCatalog(document, environmentId, options)),
      setEnabled: (environmentId, enabled) =>
        updateCatalog((document) =>
          setConnectionEnabledInCatalog(document, environmentId, enabled),
        ),
      forgetRemoved: updateCatalog(forgetRemovedConnectionsInCatalog),
      setPinned: (environmentId, pinned) =>
        updateCatalog((document) => setConnectionPinnedInCatalog(document, environmentId, pinned)),
      setLastConnectedRoute: (environmentId, routeId) =>
        updateCatalog((document) =>
          setLastConnectedRouteInCatalog(document, environmentId, routeId),
        ),
    });

    const profileStore = ProfileStore.make({
      get: (connectionId) =>
        Ref.get(catalogRef).pipe(
          Effect.map((document) =>
            Option.fromUndefinedOr(
              document.profiles.find((profile) => profile.connectionId === connectionId),
            ),
          ),
        ),
      put: (profile) =>
        updateCatalog((document) => ({
          ...document,
          profiles: replaceCatalogValue(document.profiles, (value) => value.connectionId, profile),
        })),
      remove: (connectionId) =>
        updateCatalog((document) => ({
          ...document,
          profiles: removeCatalogValue(
            document.profiles,
            (value) => value.connectionId,
            connectionId,
          ),
        })),
    });

    const credentialStore = CredentialStore.make({
      get: (connectionId) =>
        Ref.get(catalogRef).pipe(
          Effect.map((document) =>
            Option.fromUndefinedOr(
              document.credentials.find((entry) => entry.connectionId === connectionId)?.credential,
            ),
          ),
        ),
      put: (connectionId, credential) =>
        updateCatalog((document) => ({
          ...document,
          credentials: replaceCatalogValue(document.credentials, (value) => value.connectionId, {
            connectionId,
            credential,
          }),
        })),
      remove: (connectionId) =>
        updateCatalog((document) => ({
          ...document,
          credentials: removeCatalogValue(
            document.credentials,
            (value) => value.connectionId,
            connectionId,
          ),
        })),
    });

    const remoteTokenStore = TokenStore.make({
      get: (environmentId) =>
        Ref.get(catalogRef).pipe(
          Effect.map((document) =>
            Option.fromUndefinedOr(
              document.remoteDpopTokens.find((token) => token.environmentId === environmentId),
            ),
          ),
        ),
      put: (token) => updateCatalog((document) => putRemoteDpopTokenInCatalog(document, token)),
      remove: (environmentId) =>
        updateCatalog((document) => ({
          ...document,
          remoteDpopTokens: removeCatalogValue(
            document.remoteDpopTokens,
            (value) => value.environmentId,
            environmentId,
          ),
        })),
    });

    const cacheStore = Persistence.EnvironmentCacheStore.of({
      loadShell: () => Effect.succeedNone,
      saveShell: () => Effect.void,
      loadThread: () => Effect.succeedNone,
      saveThread: () => Effect.void,
      removeThread: () => Effect.void,
      loadServerConfig: () => Effect.succeedNone,
      saveServerConfig: () => Effect.void,
      loadVcsRefs: () => Effect.succeedNone,
      saveVcsRefs: () => Effect.void,
      removeVcsRefs: () => Effect.void,
      clearVcsRefs: () => Effect.void,
      clear: () => Effect.void,
    });

    const pullRequestRoutingPermissions = {
      get: () => Effect.succeed("off" as const),
      changes: Stream.succeed([]),
      set: () => Effect.void,
      forget: () => Effect.void,
    };

    return Context.make(Persistence.ConnectionTargetStore, targetStore).pipe(
      Context.add(PullRequestRoutingPermissions, pullRequestRoutingPermissions),
      Context.add(Persistence.ConnectionRegistrationStore, registrationStore),
      Context.add(ProfileStore.ConnectionProfileStore, profileStore),
      Context.add(CredentialStore.ConnectionCredentialStore, credentialStore),
      Context.add(TokenStore.RemoteDpopAccessTokenStore, remoteTokenStore),
      Context.add(Persistence.EnvironmentCacheStore, cacheStore),
      Context.add(ThreadTriageOutboxStore, triageOutboxStore),
      Context.add(EnvironmentQueryStore, null),
    );
  }),
);
