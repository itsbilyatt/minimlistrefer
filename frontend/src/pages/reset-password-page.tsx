import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthCard } from "@/components/public/auth-card";
import { PasswordField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { confirmPasswordReset } from "@/lib/password-reset-api";
import { actionClass, linkClass } from "@/lib/public-ui";
import { useFocusHeading } from "@/lib/use-focus-heading";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import { hasErrors, MIN_PASSWORD, type FieldErrors } from "@/lib/validation";
import { ApiError } from "@/lib/workspace-api";
import { cn } from "@/lib/utils";

/** The backend appends the token to the emailed link as a query parameter; a URL fragment is accepted too. */
function readToken(search: string, hash: string) {
  const token = new URLSearchParams(search).get("token") ?? new URLSearchParams(hash.replace(/^#/, "")).get("token") ?? "";
  return /^[A-Za-z0-9_-]{16,256}$/.test(token) ? token : "";
}

const PROBLEM_COPY = {
  missing: "This page needs the link from your reset email. Open the link in the email, or request a new one.",
  invalid: "This reset link is invalid, has expired or was already used. Reset links work once for one hour. Request a new one.",
} as const;

const backLink = (
  <p className="mt-6 text-center">
    <Link to="/signin" className={cn("inline-flex min-h-11 items-center text-sm", linkClass)}>
      ← Back to sign in
    </Link>
  </p>
);

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => readToken(location.search, location.hash));
  const [rejected, setRejected] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const { formRef, focusInvalid } = useFocusInvalid();
  const problem = !token ? "missing" : rejected ? "invalid" : null;
  const headingRef = useFocusHeading<HTMLHeadingElement>(done ? "done" : problem ?? "form");

  // Drop the token from the address bar and history entry once it is held in memory.
  useEffect(() => {
    if (location.hash || location.search) navigate(location.pathname, { replace: true });
  }, [location.hash, location.search, location.pathname, navigate]);

  if (problem) {
    return (
      <AuthCard title="Link can't be used" headingRef={headingRef}>
        <title>Reset link problem | minimalistrefer</title>
        <div role="alert" className="flex gap-3 text-sm leading-relaxed text-ink/80">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-danger" aria-hidden="true" />
          <p>{PROBLEM_COPY[problem]}</p>
        </div>
        <Link to="/forgot-password" className={actionClass("primary", "mt-6 w-full")}>
          Request a new link
        </Link>
        {backLink}
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard title="Password updated" headingRef={headingRef}>
        <title>Password updated | minimalistrefer</title>
        <div role="status" className="flex gap-3 text-sm leading-relaxed text-ink/80">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-dim" aria-hidden="true" />
          <p>Your password has been changed and you were signed out everywhere. Sign in with the new password.</p>
        </div>
        <Link to="/signin" className={actionClass("primary", "mt-6 w-full")}>
          Go to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set a new password" headingRef={headingRef}>
      <title>Reset password | minimalistrefer</title>
      <div aria-live="assertive">
        {formError && (
          <p role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {formError}
          </p>
        )}
      </div>
      <form
        ref={formRef}
        noValidate
        aria-busy={busy || undefined}
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          // Read raw values: passwords are not trimmed, so they match what sign-in will send.
          const data = new FormData(event.currentTarget);
          const password = String(data.get("new-password") ?? "");
          const confirmation = String(data.get("confirm-password") ?? "");
          const next: FieldErrors = {
            "new-password": password.length >= MIN_PASSWORD ? undefined : `Use at least ${MIN_PASSWORD} characters.`,
            "confirm-password": confirmation === password ? undefined : "The passwords do not match.",
          };
          setErrors(next);
          setFormError(undefined);
          if (hasErrors(next)) {
            focusInvalid();
            return;
          }
          setBusy(true);
          try {
            await confirmPasswordReset(token, password);
            setDone(true);
          } catch (failure) {
            // The server is authoritative: 400 means the link cannot be used any more.
            if (failure instanceof ApiError && failure.status === 400) setRejected(true);
            else setFormError(failure instanceof ApiError ? failure.message : "Could not reach the server. Check your connection and try again.");
          } finally {
            setBusy(false);
          }
        }}
        className="space-y-4"
      >
        <PasswordField
          id="new-password"
          label="New password"
          autoComplete="new-password"
          placeholder="New password"
          hint={`At least ${MIN_PASSWORD} characters.`}
          maxLength={128}
          error={errors["new-password"]}
          showStrength
        />
        <PasswordField
          id="confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Repeat new password"
          maxLength={128}
          error={errors["confirm-password"]}
        />
        <SubmitButton busy={busy} busyLabel="Updating" className="w-full">
          Update password
        </SubmitButton>
      </form>
      {backLink}
    </AuthCard>
  );
}
