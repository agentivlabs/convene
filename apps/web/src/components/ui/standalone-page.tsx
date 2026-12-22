import type { ReactNode } from "react";

import { ConveneMark } from "../ConveneMark";
import { Badge } from "./badge";

export function StandalonePage({ children }: { readonly children: ReactNode }) {
  return (
    // The page owns scrolling because root cannot scroll; safe centering keeps oversized cards top-aligned.
    <div className="flex h-full items-center-safe justify-center overflow-y-auto scrollbar-gutter-both bg-background px-4 py-10 text-foreground sm:px-6">
      <section className="dialog-glass w-full max-w-xl rounded-2xl border p-6">{children}</section>
    </div>
  );
}

export function StandalonePageHeader({
  context,
  title,
  description,
}: {
  readonly context?: ReactNode;
  readonly title: ReactNode;
  readonly description: ReactNode;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 text-convene-wordmark">
          <ConveneMark className="size-4 shrink-0" aria-hidden />
          {/* oxlint-disable-next-line t3code/no-untranslated-copy -- product wordmark */}
          <span className="text-sm leading-none font-bold tracking-tight">Convene</span>
          <Badge
            data-slot="standalone-brand-stage-badge"
            size="sm"
            variant="outline"
            className="border-convene-wordmark/20 bg-convene-wordmark/8 px-1.5 font-semibold tracking-wide uppercase text-convene-wordmark dark:border-convene-wordmark/30 dark:bg-convene-wordmark/14"
          >
            {/* oxlint-disable-next-line t3code/no-untranslated-copy -- release stage badge */}
            {"Beta"}
          </Badge>
        </span>
        {context ? <span className="text-sm">{context}</span> : null}
      </div>
      <h1 className="mt-6 text-xl leading-tight font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </>
  );
}
