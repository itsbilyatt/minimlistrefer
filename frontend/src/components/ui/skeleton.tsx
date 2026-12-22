import { cn } from "@/lib/utils";
import { panelClass } from "@/lib/public-ui";

/** A dark pulsing block. The pulse is switched off by the global prefers-reduced-motion rule. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-md", className)} />;
}

/** A list row placeholder: avatar plus two lines. */
export function SkeletonRow() {
  return (
    <div aria-hidden="true" className="flex min-h-16 items-center gap-3 px-4 py-3">
      <Skeleton className="size-11 shrink-0 rounded-md" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}

/** A panel of placeholder rows. Announced once as "Loading" to screen readers. */
export function SkeletonList({ rows = 4, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className={cn(panelClass, "divide-y divide-edge overflow-hidden")}>
      {Array.from({ length: rows }, (_, index) => (
        <SkeletonRow key={index} />
      ))}
    </div>
  );
}

export function SkeletonStats({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={cn(panelClass, "space-y-3 p-5")}>
          <Skeleton className="h-8 w-12" />
          <Skeleton className="h-3.5 w-24" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetail() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className={cn(panelClass, "space-y-4 p-6")}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className={cn(panelClass, "space-y-4 p-6")}>
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
