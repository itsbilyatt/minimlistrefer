import { CircleCheck, FileText, X } from "lucide-react";
import { useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { PrivacyNote, ResponseTime } from "@/components/app/response-time";
import { Avatar } from "@/components/public/avatar";
import { TextAreaField, TextField } from "@/components/public/form-fields";
import { VerifiedBadge } from "@/components/public/verified-badge";
import { SubmitButton } from "@/components/ui/submit-button";
import type { PublicReferrer } from "@/data/public-referrers";
import { useAppStore } from "@/lib/app-store";
import { sendReferral } from "@/lib/workspace-api";
import { usePublicReferrer } from "@/lib/use-directory";
import { useAuth } from "@/lib/auth-context";
import { actionClass, errorTextClass, inputClass, panelClass } from "@/lib/public-ui";
import { requestBlockReason } from "@/lib/request-access";
import { useFocusHeading } from "@/lib/use-focus-heading";
import { useFocusInvalid } from "@/lib/use-focus-invalid";
import { hasErrors, isHttpsUrl, readForm, type FieldErrors } from "@/lib/validation";
import { cn } from "@/lib/utils";

const MAX_MESSAGE = 500;
/** The counter is announced only when the user is this close to the limit, not on every keystroke. */
const WARN_AT = 450;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFile(file: File): string | undefined {
  const name = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension))) return "Upload a PDF, DOC or DOCX file.";
  if (file.size > MAX_FILE_BYTES) return `That file is ${formatSize(file.size)}. The limit is 5 MB.`;
  return undefined;
}

/** Submit a real user-owned note; attachment uploads are a separate feature. */
function RequestForm({ referrer }: { referrer: PublicReferrer }) {
  const { reload } = useAppStore();
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { formRef, focusInvalid } = useFocusInvalid();
  const headingRef = useFocusHeading<HTMLHeadingElement>(sent ? "sent" : "form");
  const firstName = referrer.name.split(" ")[0];
  const nearLimit = message.length >= WARN_AT;

  function pickFile(next: File | null) {
    if (!next) return;
    const problem = validateFile(next);
    setErrors((current) => ({ ...current, resume: problem }));
    if (problem) {
      // Reject the file but keep the error visible; clear the native input so the same file can be re-picked.
      if (fileInput.current) fileInput.current.value = "";
      setFile(null);
      return;
    }
    setFile(next);
  }

  function removeFile() {
    setFile(null);
    setErrors((current) => ({ ...current, resume: undefined }));
    if (fileInput.current) fileInput.current.value = "";
    fileInput.current?.focus();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = readForm(event.currentTarget);
    const next: FieldErrors = {
      role: values.role ? undefined : "Enter the role you're applying for.",
      "job-url": !values["job-url"]
        ? "Enter the link to the job posting."
        : isHttpsUrl(values["job-url"])
          ? undefined
          : "Use a full https:// link.",
      // readForm trims, so whitespace-only notes are treated as empty.
      message: values.message ? undefined : "Write a short note to the referrer.",
      resume: errors.resume,
    };
    setErrors(next);
    if (hasErrors(next)) {
      focusInvalid();
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await sendReferral({ referrer_username: referrer.username, role: values.role, job_url: values["job-url"], message: values.message });
      setSent(true);
      void reload().catch(() => {});
    } catch (failure) {
      setFormError(failure instanceof Error ? failure.message : "Could not send this request.");
    } finally { setBusy(false); }
  }

  if (sent) {
    return (
      <AppPage title="Request sent" description={`${firstName} will see your note and can accept or decline.`}>
        <div className={cn(panelClass, "max-w-md p-8 text-center")}>
          <CircleCheck className="mx-auto size-8 text-dim" aria-hidden="true" />
          <h2 ref={headingRef} tabIndex={-1} className="mt-3 text-base font-semibold tracking-tight text-white">
            Sent to {referrer.name}
          </h2>
          <p role="status" className="mt-2 text-sm leading-relaxed text-dim">
            Referrers choose who they refer. You&apos;ll get a notification when {firstName} replies.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link to="/requests" className={actionClass("primary")}>
              View My Requests
            </Link>
            <Link to="/directory" className={actionClass("outline")}>
              Back to Directory
            </Link>
          </div>
        </div>
      </AppPage>
    );
  }

  return (
    <AppPage
      title={`Request a referral from ${firstName}`}
      description="Referrers choose who they refer. No spam, one request per role."
      back={{ to: `/u/${referrer.username}`, label: `${referrer.name}'s profile` }}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form
          ref={formRef}
          noValidate
          aria-busy={busy || undefined}
          onSubmit={onSubmit}
          className={cn(panelClass, "min-w-0 space-y-5 p-6")}
        >
          {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
          <TextField
            id="role"
            label="Role you're applying for"
            type="text"
            maxLength={120}
            placeholder={`e.g. ${referrer.title} at ${referrer.company}`}
            error={errors.role}
          />
          <TextField
            id="job-url"
            label="Link to the job posting"
            type="url"
            inputMode="url"
            placeholder="https://"
            hint="Must start with https://"
            error={errors["job-url"]}
          />
          <div>
            <TextAreaField
              id="message"
              label="Your note"
              maxLength={MAX_MESSAGE}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Introduce yourself in a few lines and say why you fit the role."
              hint="Be specific. Mention your most relevant experience."
              error={errors.message}
              describedById="message-counter"
            />
            <p id="message-counter" className="mt-1 text-right font-mono text-xs text-dim">
              {message.length}/{MAX_MESSAGE}
            </p>
            {/* Separate live region that speaks only near the limit. */}
            <p aria-live="polite" className="sr-only">
              {nearLimit ? `${MAX_MESSAGE - message.length} characters left` : ""}
            </p>
          </div>

          <div>
            <label htmlFor="resume" className="mb-1.5 block text-sm font-medium text-ink">
              Resume uploads are not available yet. You can send a note without an attachment.
            </label>
            {file ? (
              <div className="flex items-center gap-2 rounded-md border border-line bg-canvas px-3 py-2">
                <FileText className="size-4 shrink-0 text-dim" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-all text-sm text-ink">{file.name}</span>
                <span className="shrink-0 font-mono text-xs text-dim">{formatSize(file.size)}</span>
                <button
                  type="button"
                  onClick={removeFile}
                  aria-label={`Remove ${file.name}`}
                  className="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
            <input
              ref={fileInput}
              id="resume"
              name="resume"
              type="file"
              disabled
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              aria-invalid={errors.resume ? true : undefined}
              aria-describedby={errors.resume ? "resume-error" : undefined}
              onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
              className={cn(
                inputClass,
                "p-1.5 text-dim file:mr-3 file:h-8 file:cursor-pointer file:rounded-sm file:border-0 file:bg-edge file:px-3 file:text-sm file:font-medium file:text-ink",
                file && "sr-only",
              )}
            />
            {errors.resume && (
              <p id="resume-error" role="alert" className={cn("mt-1.5 text-xs", errorTextClass)}>
                {errors.resume}
              </p>
            )}
          </div>

          <SubmitButton busy={busy} busyLabel="Sending" className="w-full sm:w-auto">
            Send request
          </SubmitButton>
        </form>

        <aside className={cn(panelClass, "h-fit p-6")}>
          <div className="flex items-center gap-3">
            <Avatar name={referrer.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{referrer.name}</p>
              <p className="truncate text-sm text-dim">
                {referrer.title} · {referrer.company}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <VerifiedBadge
              state={referrer.verified ? "verified" : "unverified"}
              domain={referrer.verified ? referrer.verifiedDomain : undefined}
            />
            <ResponseTime value={referrer.response} />
          </div>
          <PrivacyNote className="mt-4 border-t border-edge pt-4">
            {`Your email stays private until ${firstName} accepts.`}
          </PrivacyNote>
        </aside>
      </div>
    </AppPage>
  );
}

export function RequestReferralPage() {
  const { username } = useParams();
  const auth = useAuth();
  const remote = usePublicReferrer(username);
  const referrer = remote.data;
  if (remote.status !== "ready") return <p role="status" className="p-6">{remote.status === "error" ? remote.error : "Loading referrer..."} <button className="underline" onClick={remote.retry}>Retry</button></p>;

  if (!referrer) {
    return (
      <AppPage title="Profile not found" back={{ to: "/directory", label: "Directory" }}>
        <div className={cn(panelClass, "max-w-md p-8 text-center")}>
          <p className="break-words text-sm leading-relaxed text-dim">We couldn&apos;t find @{username}.</p>
          <Link to="/directory" className={actionClass("primary", "mt-6")}>
            Browse the Directory
          </Link>
        </div>
      </AppPage>
    );
  }

  // Own profile, unverified or restricted referrers can't be requested. The profile page explains why.
  if (requestBlockReason(referrer, auth)) return <Navigate to={`/u/${referrer.username}`} replace />;

  return <RequestForm key={referrer.username} referrer={referrer} />;
}
