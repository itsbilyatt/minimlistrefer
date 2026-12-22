import { Lock, Zap } from "lucide-react";
import { tagClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/** Mono chip showing how fast a referrer usually replies, for example "< 2 hrs avg". */
export function ResponseTime({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn(tagClass, className)}>
      <Zap className="size-3" aria-hidden="true" />
      {value} avg
    </span>
  );
}

/** Reminder that the candidate's email stays private until the referrer accepts. */
export function PrivacyNote({ children, className }: { children: string; className?: string }) {
  return (
    <p className={cn("flex items-start gap-1.5 text-xs leading-relaxed text-dim", className)}>
      <Lock className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
