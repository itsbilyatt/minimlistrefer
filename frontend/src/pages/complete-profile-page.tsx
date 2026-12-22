import { CircleAlert } from "lucide-react";
import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AuthCard } from "@/components/public/auth-card";
import { TextField, UsernameField } from "@/components/public/form-fields";
import { SubmitButton } from "@/components/ui/submit-button";
import { ProfileError, readProfileDraft } from "@/lib/auth-api";
import { useAuth, type AccountRole } from "@/lib/auth-context";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import {
  emailDomain,
  FREE_EMAIL_DOMAINS,
  hasErrors,
  normalizeUsername,
  readForm,
  usernameError,
  type FieldErrors,
} from "@/lib/validation";
import { cn } from "@/lib/utils";

/**
 * The first sign-in's last step: the public profile. Shown when the sign-up details could not be
 * saved automatically (another device, or the username was taken in the meantime).
 */
export function CompleteProfilePage() {
  const { pendingProfile, signedIn, loading, completeProfile } = useAuth();
  const navigate = useNavigate();
  const draft = pendingProfile ? readProfileDraft(pendingProfile.email) : null;
  const [role, setRole] = useState<AccountRole>(draft?.role ?? "seeker");
  const [username, setUsername] = useState(draft?.username ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const { formRef, focusInvalid } = useFocusInvalid();

  if (loading) return <p role="status">Checking session...</p>;
  if (signedIn) return <Navigate to="/dashboard" replace />;
  if (!pendingProfile) return <Navigate to="/signin" replace />;
  const personalEmail = FREE_EMAIL_DOMAINS.has(emailDomain(pendingProfile.email));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const values = readForm(event.currentTarget);
    const company = values.company ?? "";
    const next: FieldErrors = {
      username: usernameError(username),
      company: role !== "employee" ? undefined
        : !company ? "Enter your company." : company.length > 100 ? "Use at most 100 characters." : undefined,
    };
    setErrors(next);
    setFormError("");
    if (hasErrors(next)) { focusInvalid(); return; }
    submitting.current = true;
    setBusy(true);
    try {
      await completeProfile({ username, role, ...(role === "employee" ? { company } : {}) });
      navigate("/dashboard", { replace: true });
    } catch (error) {
      if (error instanceof ProfileError && error.field === "username") {
        setErrors({ username: error.message });
        focusInvalid();
      } else {
        setFormError(error instanceof Error && error.message ? error.message : "Could not save your profile. Please try again.");
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthCard title="Finish your profile">
      <title>Finish your profile | minimalistrefer</title>
      <p className="mb-4 text-sm leading-relaxed text-ink/80">
        Signed in as <span className="break-all font-medium text-white">{pendingProfile.email}</span>.
      </p>
      <div aria-live="assertive">
        {formError && <p role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{formError}
        </p>}
      </div>
      <form ref={formRef} noValidate onSubmit={onSubmit} aria-busy={busy || undefined}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <UsernameField id="username" label="Username" autoComplete="username" placeholder="janedoe"
            value={username} onChange={(event) => setUsername(normalizeUsername(event.target.value))}
            hint="3 to 30 characters: lowercase letters, numbers, hyphens, underscores." error={errors.username} />
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">I am a</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["seeker", "employee"] as const).map((value) => (
                <label key={value} className="block cursor-pointer">
                  <input type="radio" name="role" value={value} checked={role === value}
                    onChange={() => setRole(value)} className="peer sr-only" />
                  <span className={cn(
                    "flex min-h-11 items-center rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150",
                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                    role === value ? "border-accent bg-accent/10 text-white" : "border-line text-ink/80 hover:border-dim hover:text-white",
                  )}>{value === "seeker" ? "Job seeker" : "Employee"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {role === "employee" && (
            <div className="space-y-3 rounded-md border border-edge p-4">
              {personalEmail && <p className="text-sm leading-relaxed text-warning">
                Employee accounts need a company email. This account uses a personal address, so sign up again
                with your work email to refer candidates.
              </p>}
              <TextField id="company" label="Company" type="text" autoComplete="organization"
                placeholder="Company name" defaultValue={draft?.company ?? ""} error={errors.company} />
            </div>
          )}
          <SubmitButton busy={busy} busyLabel="Saving" className="w-full">Save profile</SubmitButton>
        </fieldset>
      </form>
    </AuthCard>
  );
}
