import { BadgeCheck, Clock, FlaskConical, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export type VerificationState = "verified" | "pending" | "unverified" | "sample";

const chip = "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs";

/**
 * Verification badge. Verified is the only emerald state, with the spec'd 1px ring and small glow.
 * Pending and unverified use text and icons as well as color, so state is never carried by color alone.
 */
export function VerifiedBadge({
  state = "verified",
  domain,
  verifyTo = "/settings/account",
}: {
  state?: VerificationState;
  /** Verified work email domain, for example "google.com". */
  domain?: string;
  /** Where the "Verify work email" link points in the pending state. */
  verifyTo?: string;
}) {
  if (state === "verified") {
    const label = domain ? `@${domain}` : "Verified";
    return (
      <span
        role="img"
        aria-label={domain ? `Verified employee, @${domain}` : "Verified employee"}
        className={cn(chip, "verified-glow bg-accent/10 text-accent")}
      >
        <BadgeCheck className="size-3.5" aria-hidden="true" />
        <span aria-hidden="true">{label}</span>
      </span>
    );
  }

  if (state === "pending") {
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <span className={cn(chip, "border border-warning/40 bg-warning/10 text-warning")}>
          <Clock className="size-3.5" aria-hidden="true" />
          Verification pending
        </span>
        <Link
          to={verifyTo}
          className="font-mono text-xs text-ink underline decoration-dim underline-offset-4 transition-colors duration-150 hover:text-white"
        >
          Verify work email
        </Link>
      </span>
    );
  }

  if (state === "sample") {
    return (
      <span
        className={cn(chip, "border border-line text-dim")}
        title="Generated for the showcase. The person and company are fictional."
      >
        <FlaskConical className="size-3.5" aria-hidden="true" />
        Sample profile
      </span>
    );
  }
  return (
    <span className={cn(chip, "border border-line text-dim")}>
      <ShieldAlert className="size-3.5" aria-hidden="true" />
      Unverified
    </span>
  );
}
