import { Check, CircleDot, Clock, X, type LucideIcon } from "lucide-react";
import { STATUS_LABEL, type RequestStatus } from "@/data/app-data";
import { cn } from "@/lib/utils";

/**
 * Request statuses use a neutral palette. Emerald is reserved for verified state, the primary CTA and focus rings.
 * Each status has an icon so it is readable without color.
 */
const styles: Record<RequestStatus, { className: string; icon: LucideIcon }> = {
  pending: { className: "border-line bg-white/5 text-ink", icon: Clock },
  accepted: { className: "border-ink/40 text-ink", icon: CircleDot },
  referred: { className: "border-ink/40 bg-white/10 text-white", icon: Check },
  declined: { className: "border-edge text-dim", icon: X },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { className, icon: Icon } = styles[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
