import type { ScopedThreadRef } from "@t3tools/contracts";
import type { M } from "gt-react";

export function popOutThread(_threadRef: ScopedThreadRef, _m: M): void {}

export function useReturnToMainWindow(): (() => void) | null {
  return null;
}
