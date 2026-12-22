import * as Schema from "effect/Schema";
import type { ReactNode } from "react";

export class DiffWorkerError extends Schema.TaggedError<DiffWorkerError>()("DiffWorkerError", {
  operation: Schema.Literals(["create-worker", "get-render-options", "set-render-options"]),
  themeName: Schema.String,
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return `Diff worker operation ${this.operation} failed for theme ${this.themeName}.`;
  }
}

export function useDiffWorkerPoolReady(_workerPool: unknown): boolean {
  return true;
}

export function useDiffWorkerPool(): undefined {
  return undefined;
}

export function DiffWorkerPoolProvider({ children }: { children?: ReactNode }) {
  return children;
}
