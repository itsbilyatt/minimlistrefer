import { ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { actionClass } from "@/lib/public-ui";

/**
 * Shown to employees who haven't verified a work email. Dismissible for the session: the state lives in
 * memory, so it returns after a reload, which is intended while there is no backend.
 */
export function VerificationBanner() {
  const { role, verified } = useAuth();
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(false);

  if (role !== "employee" || verified || dismissed) return null;

  return (
    <section aria-label="Verification needed" className="border-b border-edge bg-card">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:items-center sm:px-6">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning sm:mt-0" aria-hidden="true" />
        <p className="flex-1 text-sm leading-relaxed text-ink/80">
          Verify your work email to appear in the directory. Until then your profile shows as unverified and stays hidden.
        </p>
        {pathname !== "/settings/account" && (
          <Link to="/settings/account" className={actionClass("outline", "min-h-9 px-3")}>
            Verify now
          </Link>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss verification banner"
          className="-my-1 flex size-11 shrink-0 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
