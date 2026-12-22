import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { ConnectionDriver } from "../../../../../packages/client-runtime/src/connection/driver.ts";
import { offlineConnectionDriver } from "../offlineEnvironment";

export {
  ConnectionDriver,
  ConnectionRouteOrder,
  type ConnectionConnectOptions,
  type ConnectionDriverProgress,
  type EnvironmentConnectionLease,
  type RouteCheck,
  type RouteConnection,
  type RouteOrder,
  type RoutePreflight,
} from "../../../../../packages/client-runtime/src/connection/driver.ts";

export const make = Effect.succeed(offlineConnectionDriver);

export const layer = Layer.succeed(ConnectionDriver, offlineConnectionDriver);
