import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/**
 * Row of filter chips. Toggle buttons with aria-pressed, in a labelled list.
 * Vertical padding keeps the focus outline from being clipped by overflow-x, an edge fade hints at
 * more chips off screen, and the active chip is scrolled into view.
 */
export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
  showCheck = true,
}: {
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Shows a check icon on the active chip so the state is not carried by color alone. */
  showCheck?: boolean;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value]);

  return (
    <div className="relative -mx-4 sm:mx-0">
      <div className="overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,black_calc(100%_-_2rem),transparent)] sm:px-1 sm:[mask-image:none]">
        <ul aria-label={label} className="flex w-max gap-2 pr-8 sm:w-auto sm:flex-wrap sm:pr-0">
          {options.map((option) => {
            const active = option.value === value;
            return (
              <li key={option.value}>
                <button
                  ref={active ? activeRef : undefined}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange(option.value)}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors duration-150",
                    active
                      ? "border-accent bg-accent/10 text-white"
                      : "border-line text-ink/80 hover:border-dim hover:text-white",
                  )}
                >
                  {showCheck && active && <Check className="size-3.5 text-accent" aria-hidden="true" />}
                  {option.label}
                  {option.count !== undefined && <span className="font-mono text-xs text-dim">{option.count}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
