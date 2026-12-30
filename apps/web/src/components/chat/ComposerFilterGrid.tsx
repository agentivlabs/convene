import { cn } from "~/lib/utils";

export function ComposerFilterGrid<Value extends string>(props: {
  label: string;
  options: readonly { value: Value; label: string; count?: number }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  return (
    <div
      role="group"
      aria-label={props.label}
      className="@container min-h-0 min-w-0 overflow-y-auto"
    >
      <div className="grid grid-cols-4 gap-1 @max-[15rem]:grid-cols-2 @min-[36rem]:grid-cols-8 @min-[41rem]:gap-1.5">
        {props.options.map(({ value, label, count }) => {
          const selected = value === props.value;
          return (
            <button
              key={value}
              type="button"
              data-composer-filter={value}
              aria-pressed={selected}
              className={cn(
                "inline-flex min-h-8 min-w-0 cursor-pointer items-center justify-center gap-0.5 rounded-lg border px-0.5 font-medium text-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring @max-[18rem]:flex-col @max-[18rem]:gap-0 @min-[41rem]:gap-1 @min-[41rem]:text-xs [@media(max-height:520px)]:min-h-6",
                selected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-secondary/60 text-secondary-foreground hover:border-primary hover:bg-accent hover:text-accent-foreground",
              )}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => props.onChange(value)}
            >
              <span className="min-w-0 wrap-anywhere">{label}</span>
              {count !== undefined ? (
                <span
                  className={cn(
                    "min-w-3.5 shrink-0 rounded-sm px-0.5 font-normal text-2xs tabular-nums",
                    selected ? "bg-primary-foreground/20" : "bg-foreground/5 text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
