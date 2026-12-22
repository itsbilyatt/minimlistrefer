import { VerifiedBadge } from "@/components/public/verified-badge";
import { useAuth } from "@/lib/auth-context";
import { panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/**
 * Verification state is database-owned: an employee is verified when the confirmed sign-in email
 * is on a company domain. There is nothing to send from here.
 */
export function VerificationCard() {
  const { verified, verifiedDomain } = useAuth();
  return (
    <section className={cn(panelClass, "space-y-4 p-6")} aria-labelledby="verify-heading">
      <h2 id="verify-heading" className="text-base font-semibold tracking-tight text-white">Work email</h2>
      <VerifiedBadge state={verified ? "verified" : "unverified"} domain={verifiedDomain} />
      <p className="text-sm leading-relaxed text-dim">
        {verified
          ? "You confirmed your work email when you signed up. Only its domain is shown on your profile."
          : "Your account email is not a confirmed company address, so your profile stays unverified."}
      </p>
    </section>
  );
}
