import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { ResumeDownload } from "@/components/app/resume-download";
import { PrivacyNote } from "@/components/app/response-time";
import { StatusBadge } from "@/components/app/status-badge";
import { StickyActionBar } from "@/components/app/sticky-action-bar";
import { Timeline } from "@/components/app/timeline";
import { Avatar } from "@/components/public/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonDetail } from "@/components/ui/skeleton";
import { SubmitButton } from "@/components/ui/submit-button";
import type { IncomingReferral, RequestStatus } from "@/data/app-data";
import { useAppStore } from "@/lib/app-store";
import { actionClass, linkClass, panelClass, sectionLabelClass, tagClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

type Pending = RequestStatus | null;

function ReferralDetail({ referral }: { referral: IncomingReferral }) {
  const { setReferralStatus, timelines } = useAppStore();
  const [busy, setBusy] = useState<Pending>(null);
  const [error, setError] = useState<string>();
  const [confirmDecline, setConfirmDecline] = useState(false);

  const status = referral.status;
  const shareEmail = status === "accepted" || status === "referred";
  const events = timelines[referral.id] ?? [];

  async function change(next: RequestStatus) {
    setError(undefined);
    setBusy(next);
    try {
      await setReferralStatus(referral.id, next);
      setConfirmDecline(false);
    } catch {
      setError("Couldn't update this request. Try again.");
    } finally {
      setBusy(null);
    }
  }

  /** The same actions render in the sidebar (desktop) and the sticky bar (mobile). */
  const actions =
    status === "pending" ? (
      <>
        <SubmitButton type="button" busy={busy === "accepted"} busyLabel="Accepting" disabled={busy !== null} onClick={() => change("accepted")}>
          Accept request
        </SubmitButton>
        <button type="button" disabled={busy !== null} onClick={() => setConfirmDecline(true)} className={actionClass("outline")}>
          Decline
        </button>
      </>
    ) : status === "accepted" ? (
      <SubmitButton type="button" busy={busy === "referred"} busyLabel="Saving" onClick={() => change("referred")}>
        Mark as referred
      </SubmitButton>
    ) : null;

  return (
    <AppPage
      title={`${referral.candidateName} · ${referral.role}`}
      description={referral.candidateHeadline}
      back={{ to: "/referrals", label: "Incoming Requests" }}
      actions={<StatusBadge status={status} />}
      hasStickyBar={actions !== null}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <section className={cn(panelClass, "p-6")}>
            <h2 className={sectionLabelClass}>Their message</h2>
            <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink/80">{referral.message}</p>

            <h2 className={cn(sectionLabelClass, "mt-8")}>Skills</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {referral.skills.map((skill) => (
                <li key={skill} className={cn(tagClass, "max-w-full break-all")}>
                  {skill}
                </li>
              ))}
            </ul>

            <dl className="mt-6 grid gap-4 border-t border-edge pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-dim">Received</dt>
                <dd className="mt-1 font-mono text-sm text-ink/80">{referral.receivedAt}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wider text-dim">Resume</dt>
                <dd className="mt-1 text-sm text-ink/80">
                  <ResumeDownload
                    requestId={referral.id}
                    name={referral.resume}
                    size={referral.resumeSize}
                    canDownload={shareEmail}
                    lockedNote="You can download the resume after you accept."
                  />
                </dd>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-dim">Job posting</dt>
                <dd className="mt-1">
                  <a
                    href={referral.jobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn("inline-flex min-h-11 items-center gap-1.5 break-all text-sm", linkClass)}
                  >
                    {referral.jobUrl}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <Timeline events={events} title="Timeline" />
        </div>

        <aside className={cn(panelClass, "h-fit p-6")}>
          <div className="flex items-center gap-3">
            <Avatar name={referral.candidateName} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{referral.candidateName}</p>
              <p className="truncate text-sm text-dim">{referral.candidateHeadline}</p>
            </div>
          </div>

          <div className="mt-5 border-t border-edge pt-5">
            {error && (
              <div className="mb-4">
                <InlineError message={error} />
              </div>
            )}

            {status === "pending" && (
              <>
                <p className="text-sm leading-relaxed text-ink/80">
                  Accept to share contact details and move forward. You can decline without giving a reason.
                </p>
                <div className="mt-4 hidden flex-col gap-3 lg:flex [&>*]:w-full">{actions}</div>
              </>
            )}

            {status === "accepted" && (
              <>
                <p className="text-sm leading-relaxed text-ink/80">
                  Submit the referral through your company&apos;s internal portal, then mark it here.
                </p>
                <div className="mt-4 hidden lg:block [&>*]:w-full">{actions}</div>
              </>
            )}

            {status === "referred" && (
              <p className="text-sm leading-relaxed text-ink/80">
                You referred {referral.candidateName}. Any bonus is paid by your company under its own policy.
              </p>
            )}

            {status === "declined" && <p className="text-sm leading-relaxed text-ink/80">You declined this request.</p>}
          </div>

          {shareEmail ? (
            <p className="mt-5 break-all text-sm text-ink/80">
              Contact:{" "}
              <a href={`mailto:${referral.candidateEmail}`} className={linkClass}>
                {referral.candidateEmail}
              </a>
            </p>
          ) : (
            <PrivacyNote className="mt-5">Their email is shared only after you accept.</PrivacyNote>
          )}
        </aside>
      </div>

      {actions && <StickyActionBar label="Request actions">{actions}</StickyActionBar>}

      <ConfirmDialog
        open={confirmDecline}
        onOpenChange={setConfirmDecline}
        title={`Decline ${referral.candidateName}?`}
        description="They'll be told you declined. You don't need to give a reason, and this can't be undone."
        confirmLabel="Decline request"
        busyLabel="Declining"
        busy={busy === "declined"}
        error={error}
        onConfirm={() => change("declined")}
      />
    </AppPage>
  );
}

export function ReferralDetailPage() {
  const { id } = useParams();
  const { referrals } = useAppStore();
  const { state, reload: retry } = useAppStore();
  const referral = referrals.find((item) => item.id === id);

  if (state.status === "loading") {
    return (
      <AppPage title="Loading request" back={{ to: "/referrals", label: "Incoming Requests" }}>
        <SkeletonDetail />
      </AppPage>
    );
  }

  if (state.status === "error") {
    return (
      <AppPage title="Request" back={{ to: "/referrals", label: "Incoming Requests" }}>
        <InlineError message="We couldn't load this request." onRetry={retry} />
      </AppPage>
    );
  }

  if (!referral) {
    return (
      <AppPage title="Request not found" back={{ to: "/referrals", label: "Incoming Requests" }}>
        <div className={cn(panelClass, "max-w-md p-8 text-center")}>
          <p className="text-sm leading-relaxed text-dim">We couldn&apos;t find that request.</p>
          <Link to="/referrals" className={actionClass("primary", "mt-6")}>
            Back to Incoming Requests
          </Link>
        </div>
      </AppPage>
    );
  }

  return <ReferralDetail key={referral.id} referral={referral} />;
}
