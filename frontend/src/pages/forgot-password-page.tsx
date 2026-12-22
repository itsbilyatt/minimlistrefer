import { MailCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { AuthCard } from "@/components/public/auth-card";
import { TextField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestPasswordReset } from "@/lib/password-reset-api";
import { actionClass, linkClass } from "@/lib/public-ui";
import { ApiError } from "@/lib/workspace-api";
import { useFocusHeading } from "@/lib/use-focus-heading";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import { isEmail, readForm } from "@/lib/validation";
import { cn } from "@/lib/utils";

const backLink = (
  <p className="mt-6 text-center">
    <Link to="/signin" className={cn("inline-flex min-h-11 items-center text-sm", linkClass)}>
      ← Back to sign in
    </Link>
  </p>
);

export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { formRef, focusInvalid } = useFocusInvalid();
  // Focus moves to the heading when the card swaps, since the submit button unmounts.
  const headingRef = useFocusHeading<HTMLHeadingElement>(sentTo ? "sent" : "form");

  if (sentTo) {
    return (
      <AuthCard title="Check your email" headingRef={headingRef}>
        <title>Check your email | minimalistrefer</title>
        <div role="status" className="flex gap-3 text-sm leading-relaxed text-ink/80">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-dim" aria-hidden="true" />
          <p>
            If an account exists for <span className="break-all font-medium text-white">{sentTo}</span>, a reset link is
            on its way. It can take a few minutes. Check your spam folder too.
          </p>
        </div>
        <button type="button" onClick={() => setSentTo(null)} className={actionClass("outline", "mt-6 w-full")}>
          Use a different email
        </button>
        {backLink}
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we'll send you a reset link." headingRef={headingRef}>
      <title>Forgot password | minimalistrefer</title>

      <form
        ref={formRef}
        noValidate
        aria-busy={busy || undefined}
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          const { email = "" } = readForm(event.currentTarget);
          if (!isEmail(email)) {
            setError("Enter a valid email address.");
            focusInvalid();
            return;
          }
          setError(undefined);
          setBusy(true);
          try {
            await requestPasswordReset(email.trim());
            setSentTo(email.trim());
          } catch (failure) {
            setError(failure instanceof ApiError ? failure.message : "Could not reach the server. Check your connection and try again.");
            focusInvalid();
          } finally {
            setBusy(false);
          }
        }}
        className="space-y-4"
      >
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={error}
        />

        <SubmitButton busy={busy} busyLabel="Sending" className="w-full">
          Send reset link
        </SubmitButton>
      </form>

      {backLink}
    </AuthCard>
  );
}
