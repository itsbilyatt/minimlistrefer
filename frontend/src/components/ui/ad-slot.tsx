import { useAsync } from "./use-async";
import { Skeleton } from "./skeleton";
import { cn } from "@/lib/utils";

interface Ad {
  title: string;
  body: string;
  href: string;
  cta: string;
}

/** Mock native ad. Replace with the ad network response. Resolve to null when no ad is available. */
function loadAd(): Ad | null {
  return {
    title: "Interview prep for backend roles",
    body: "Practice system design with timed mock interviews.",
    href: "https://example.com/ads/interview-prep",
    cta: "Learn more",
  };
}

/**
 * Native ad placement. The slot reserves a fixed height while the ad loads, so content below never
 * moves when it arrives. If no ad loads, the slot collapses so there is no empty box.
 */
export function AdSlot({ className }: { className?: string }) {
  const { state } = useAsync(loadAd);

  if (state.status === "error" || (state.status === "ready" && state.data === null)) return null;

  return (
    <aside aria-label="Sponsored" className={cn("min-h-24 rounded-md border border-edge bg-card p-4", className)}>
      <p className="font-mono text-xs uppercase tracking-wider text-dim">Sponsored</p>
      {state.status === "loading" ? (
        <div className="mt-3 space-y-2" role="status" aria-label="Loading sponsored content">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      ) : (
        state.status === "ready" &&
        state.data && (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="break-words text-sm font-medium text-white">{state.data.title}</p>
              <p className="break-words text-sm text-dim">{state.data.body}</p>
            </div>
            <a
              href={state.data.href}
              target="_blank"
              rel="noreferrer sponsored"
              className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-ink underline decoration-dim underline-offset-4 transition-colors duration-150 hover:text-white"
            >
              {state.data.cta}
              <span className="sr-only"> (sponsored, opens in a new tab)</span>
            </a>
          </div>
        )
      )}
    </aside>
  );
}
