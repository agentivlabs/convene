import { useGT } from "gt-react";
import type { ReactNode } from "react";

export function DraftHeroProjectHeading({ children }: { children: ReactNode }) {
  const gt = useGT();

  return (
    <div className="group/draft-hero relative w-full">
      <h1 className="flex w-full flex-col items-center justify-center gap-2 text-center font-normal text-2xl text-foreground tracking-tight sm:text-3xl">
        <span className="max-w-full [@media(max-height:28rem)]:sr-only">
          {gt`What would you like to work on?`}
        </span>
        <span className="flex min-w-0 max-w-full items-baseline justify-center text-base tracking-normal">
          <span className="min-w-0">{children}</span>
        </span>
      </h1>
    </div>
  );
}
