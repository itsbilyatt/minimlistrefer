import { Building2, CircleAlert, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { AuthCard } from "@/components/public/auth-card";
import { PasswordField, TextField, UsernameField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { useAuth, type AccountRole } from "@/lib/auth-context";
import { actionClass, linkClass } from "@/lib/public-ui";
import { signup, SignupError } from "@/lib/signup-api";
import { useFocusHeading } from "@/lib/use-focus-heading";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import {
  emailDomain,
  FREE_EMAIL_DOMAINS,
  hasErrors,
  isEmail,
  MIN_PASSWORD,
  normalizeUsername,
  readForm,
  usernameError,
  type FieldErrors,
} from "@/lib/validation";
import { cn } from "@/lib/utils";

const ROLES: { value: AccountRole; label: string; description: string; icon: typeof Search }[] = [
  { value: "seeker", label: "Job seeker", description: "I want a referral", icon: Search },
  { value: "employee", label: "Employee", description: "I can refer others", icon: Building2 },
];

const FIELD_LABEL: Record<string, string> = {
  "full-name": "Full name",
  username: "Username",
  email: "Email",
  password: "Password",
  company: "Company",
};

export function SignUpPage() {
  const [role, setRole] = useState<AccountRole>("seeker");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const submitting = useRef(false);
  const { signedIn } = useAuth();
  const { formRef, focusInvalid } = useFocusInvalid();
  const summaryRef = useRef<HTMLDivElement>(null);
  const headingRef = useFocusHeading<HTMLHeadingElement>(createdEmail ? "created" : "form");

  useEffect(() => {
    if (formError && !hasErrors(errors)) summaryRef.current?.focus();
  }, [formError, errors]);

  if (signedIn) return <Navigate to="/dashboard" replace />;

  if (createdEmail) {
    return (
      <AuthCard title="Check your email" headingRef={headingRef}>
        <title>Check your email | minimalistrefer</title>
        <div role="status" className="space-y-3 text-sm leading-relaxed text-ink/80">
          <p>We sent a confirmation link to <span className="break-all font-medium text-white">{createdEmail}</span>.</p>
          <p>Open it to confirm your address, then sign in. If an account already uses this email, no new email is sent.</p>
        </div>
        <Link to="/signin" className={actionClass("primary", "mt-6 w-full")}>
          Sign in
        </Link>
      </AuthCard>
    );
  }

  const summary = Object.entries(errors).filter((entry): entry is [string, string] => Boolean(entry[1]));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = readForm(form);
    // Password whitespace is meaningful; readForm trims other text fields.
    const rawPassword = new FormData(form).get("password");
    const password = typeof rawPassword === "string" ? rawPassword : "";
    setFormError("");
    const email = values.email ?? "";
    const next: FieldErrors = {
      "full-name": !values["full-name"] ? "Enter your name."
        : values["full-name"].length > 80 ? "Use at most 80 characters." : undefined,
      username: usernameError(values.username ?? ""),
      email: !isEmail(email)
        ? role === "employee" ? "Enter your work email address." : "Enter a valid email address."
        : role === "employee" && FREE_EMAIL_DOMAINS.has(emailDomain(email))
          ? "Use your company email, not a personal address like Gmail."
          : undefined,
      password: password.length < MIN_PASSWORD
        ? `Use at least ${MIN_PASSWORD} characters.`
        : password.length > 128 ? "Use at most 128 characters." : undefined,
    };
    if (role === "employee") {
      next.company = !values.company ? "Enter your company."
        : values.company.length > 100 ? "Use at most 100 characters." : undefined;
    }
    setErrors(next);
    if (hasErrors(next)) {
      focusInvalid();
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const account = await signup({
        name: values["full-name"],
        username: values.username,
        email: values.email,
        password,
        role,
        ...(role === "employee" ? { company: values.company } : {}),
      });
      form.reset();
      setCreatedEmail(account.email);
    } catch (error) {
      if (error instanceof SignupError) {
        setErrors(error.fields);
        setFormError(error.message);
        if (hasErrors(error.fields)) focusInvalid();
      } else {
        setFormError("Could not confirm account creation. Please try again later.");
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Create your free account" headingRef={headingRef}>
      <title>Sign up | minimalistrefer</title>

      <div ref={summaryRef} tabIndex={-1} aria-live="assertive">
        {formError && (
          <p role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            {formError}
          </p>
        )}
        {summary.length > 0 && (
          <div role="alert" className="mb-4 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
            <p className="flex items-center gap-2 font-medium">
              <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
              Fix {summary.length} {summary.length === 1 ? "field" : "fields"} to continue
            </p>
            <ul className="mt-2 list-inside list-disc space-y-0.5 pl-1">
              {summary.map(([field, message]) => (
                <li key={field}>
                  <a
                    href={`#${field}`}
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById(field)?.focus();
                    }}
                    className="underline underline-offset-2"
                  >
                    {FIELD_LABEL[field] ?? field}
                  </a>
                  : {message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <form ref={formRef} noValidate onSubmit={onSubmit} aria-busy={busy || undefined}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <TextField
            id="full-name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Jane Doe"
            error={errors["full-name"]}
          />
          <UsernameField
            id="username"
            label="Username"
            autoComplete="username"
            placeholder="janedoe"
            value={username}
            onChange={(event) => setUsername(normalizeUsername(event.target.value))}
            hint="3 to 30 characters: lowercase letters, numbers, hyphens, underscores."
            error={errors.username}
          />
          <TextField
            id="email"
            label={role === "employee" ? "Work email" : "Email"}
            type="email"
            autoComplete="email"
            placeholder={role === "employee" ? "you@company.com" : "you@example.com"}
            hint={role === "employee" ? "You sign in with it. Never shown publicly; only its domain is." : undefined}
            error={errors.email}
          />
          <PasswordField
            id="password"
            label="Password"
            autoComplete="new-password"
            placeholder="Create a password"
            hint={`At least ${MIN_PASSWORD} characters. Longer with mixed case and numbers is stronger.`}
            error={errors.password}
            showStrength
          />

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">I am a</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {ROLES.map((item) => (
                <label key={item.value} className="block cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value={item.value}
                    checked={role === item.value}
                    onChange={() => setRole(item.value)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-md border px-3 py-2 transition-colors duration-150",
                      "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                      role === item.value
                        ? "border-accent bg-accent/10 text-white"
                        : "border-line text-ink/80 hover:border-dim hover:text-white",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">{item.label}</span>
                      <span className="block text-xs text-dim">{item.description}</span>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {role === "employee" && (
            <div className="space-y-4 rounded-md border border-edge p-4">
              <p className="text-sm leading-relaxed text-ink/80">
                Employees sign up with their work email. Confirming it from the link we send verifies your
                employment, and your profile shows the confirmed company domain.
              </p>
              <TextField
                id="company"
                label="Company"
                type="text"
                autoComplete="organization"
                placeholder="Company name"
                error={errors.company}
              />
            </div>
          )}

          <SubmitButton busy={busy} busyLabel="Creating account" className="w-full">
            Create account
          </SubmitButton>
        </fieldset>
      </form>

      <p className="mt-4 text-center text-xs leading-relaxed text-dim">
        Free for job seekers and employees. Native ads cover our costs. We take no cut of any referral bonus.
      </p>

      <p className="mt-4 text-center text-sm text-dim">
        Already have an account?{" "}
        <Link to="/signin" className={cn("inline-flex min-h-11 items-center", linkClass)}>
          Sign in
        </Link>
      </p>

      <p className="text-center text-xs leading-relaxed text-dim">
        By signing up you agree to our{" "}
        <Link to="/terms" className="underline transition-colors duration-150 hover:text-white">
          Terms
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="underline transition-colors duration-150 hover:text-white">
          Privacy Policy
        </Link>
        .
      </p>
    </AuthCard>
  );
}
