import { resolveInitialThreadSidebarWidth as initialWidth } from "../../../src/components/threadSidebarWidth";

export * from "../../../src/components/threadSidebarWidth";

export function resolveInitialThreadSidebarWidth(storedWidth: number | null) {
  return initialWidth(storedWidth ?? 328);
}
