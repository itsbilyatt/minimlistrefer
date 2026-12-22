import { CircleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthCard } from "@/components/public/auth-card";
import { PasswordField, TextField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { AuthError } from "@/lib/auth-api";
import { useAuth } from "@/lib/auth-context";
import { linkClass } from "@/lib/public-ui";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import { hasErrors, isEmail, type FieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function SignInPage() {
  const { signedIn, pendingProfile, loading, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const { formRef, focusInvalid } = useFocusInvalid();
  const from = location.state?.from;
  // Only same-origin app paths are valid return destinations.
  const pathname = typeof from?.pathname === "string" ? from.pathname : "";
  const safe = pathname.startsWith("/") && !pathname.startsWith("//")
    && !pathname.includes(String.fromCharCode(92)) && !["/signin", "/signup"].includes(pathname);
  const destination = safe
    ? `${pathname}${typeof from.search === "string" ? from.search : ""}${typeof from.hash === "string" ? from.hash : ""}`
    : "/dashboard";

  useEffect(() => { if (formError) errorRef.current?.focus(); }, [formError]);

  if (loading) return <p role="status">Checking session...</p>;
  if (signedIn) return <Navigate to={destination} replace />;
  if (pendingProfile) return <Navigate to="/complete-profile" replace />;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const next: FieldErrors = {
      email: isEmail(email) ? undefined : "Enter the email you signed up with.",
      password: password ? undefined : "Enter your password.",
    };
    setErrors(next);
    setFormError("");
    if (hasErrors(next)) { focusInvalid(); return; }
    submitting.current = true;
    setBusy(true);
    try {
      await signIn(email, password);
      form.reset();
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(error instanceof AuthError ? error.message : "Could not sign in. Please try again.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Welcome back">
      <title>Sign in | minimalistrefer</title>
      <div ref={errorRef} tabIndex={-1} aria-live="assertive" className={cn(formError && "mb-4")}>
        {formError && <p role="alert" className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{formError}
        </p>}
      </div>
      <form ref={formRef} noValidate onSubmit={onSubmit} aria-busy={busy || undefined}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <TextField id="email" label="Email" type="email" autoComplete="email"
            placeholder="you@example.com" maxLength={254} error={errors.email} />
          <PasswordField id="password" label="Password" autoComplete="current-password"
            placeholder="Your password" maxLength={128} error={errors.password} />
          <p className="text-xs"><Link to="/forgot-password" className={linkClass}>Forgot your password?</Link></p>
          <SubmitButton busy={busy} busyLabel="Signing in" className="w-full">Sign in</SubmitButton>
        </fieldset>
      </form>
      <p className="mt-6 text-center text-sm text-dim">
        Don&apos;t have an account? <Link to="/signup" className={cn("inline-flex min-h-11 items-center", linkClass)}>Sign up</Link>
      </p>
    </AuthCard>
  );
}
