import type { TimelineEvent } from "@/data/app-data";
import { panelClass, sectionLabelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/** Vertical event list. The latest event is marked with a solid square, earlier ones with an outline. */
export function Timeline({ events, title = "Timeline" }: { events: TimelineEvent[]; title?: string }) {
  return (
    <section className={cn(panelClass, "p-6")}>
      <h2 className={sectionLabelClass}>{title}</h2>
      <ol className="mt-4 space-y-4">
        {events.map((event, index) => {
          const latest = index === events.length - 1;
          return (
            <li key={`${event.label}-${index}`} className="flex gap-3">
              <span
                aria-hidden="true"
                className={cn("mt-1.5 size-2.5 shrink-0 rounded-sm border", latest ? "border-ink bg-ink" : "border-line")}
              />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium text-white">
                  {event.label}
                  {latest && <span className="sr-only"> (latest)</span>}
                </p>
                <p className="font-mono text-xs text-dim">{event.date}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
