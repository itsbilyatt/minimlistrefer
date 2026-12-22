import { CircleAlert } from "lucide-react";
import { actionClass, panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/** Message plus a Retry button. Use in every list and detail page so a failed request does not blank the page. */
export function InlineError({
  message = "Something went wrong while loading this.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn(panelClass, "flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center", className)}>
      <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden="true" />
      <p className="flex-1 text-sm text-ink/80">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={actionClass("outline")}>
          Retry
        </button>
      )}
    </div>
  );
}
