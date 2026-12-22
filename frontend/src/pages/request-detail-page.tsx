import { ExternalLink } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { ResumeDownload } from "@/components/app/resume-download";
import { ResponseTime } from "@/components/app/response-time";
import { StatusBadge } from "@/components/app/status-badge";
import { Timeline } from "@/components/app/timeline";
import { Avatar } from "@/components/public/avatar";
import { VerifiedBadge } from "@/components/public/verified-badge";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonDetail } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/app-store";
import { actionClass, linkClass, panelClass, sectionLabelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

export function RequestDetailPage() {
  const { id } = useParams();
  const { state: workspaceState, requests, reload: retry } = useAppStore();
  const state = { ...workspaceState, data: requests.find((request) => request.id === id) ?? null };

  if (state.status === "loading") {
    return (
      <AppPage title="Loading request" back={{ to: "/requests", label: "My Requests" }}>
        <SkeletonDetail />
      </AppPage>
    );
  }

  if (state.status === "error") {
    return (
      <AppPage title="Request" back={{ to: "/requests", label: "My Requests" }}>
        <InlineError message="We couldn't load this request." onRetry={retry} />
      </AppPage>
    );
  }

  const request = state.data;

  if (!request) {
    return (
      <AppPage title="Request not found" back={{ to: "/requests", label: "My Requests" }}>
        <div className={cn(panelClass, "max-w-md p-8 text-center")}>
          <p className="text-sm leading-relaxed text-dim">We couldn&apos;t find that request.</p>
          <Link to="/requests" className={actionClass("primary", "mt-6")}>
            Back to My Requests
          </Link>
        </div>
      </AppPage>
    );
  }

  const referrer = request.referrer;

  return (
    <AppPage
      title={request.role}
      description={referrer ? `Request to ${referrer.name} at ${referrer.company}` : undefined}
      back={{ to: "/requests", label: "My Requests" }}
      actions={<StatusBadge status={request.status} />}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <section className={cn(panelClass, "p-6")}>
            <h2 className={sectionLabelClass}>Your message</h2>
            <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink/80">{request.message}</p>

            <dl className="mt-6 grid gap-4 border-t border-edge pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-dim">Sent</dt>
                <dd className="mt-1 font-mono text-sm text-ink/80">{request.sentAt}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-dim">Request ID</dt>
                <dd className="mt-1 font-mono text-sm text-ink/80">{request.id}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs uppercase tracking-wider text-dim">Resume</dt>
                <dd className="mt-1 text-sm text-ink/80">
                  <ResumeDownload requestId={request.id} name={request.resume} size={request.resumeSize} canDownload lockedNote="" />
                </dd>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-dim">Job posting</dt>
                <dd className="mt-1">
                  <a
                    href={request.jobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn("inline-flex min-h-11 items-center gap-1.5 break-all text-sm", linkClass)}
                  >
                    {request.jobUrl}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <Timeline events={request.timeline} />
        </div>

        {referrer && (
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
            <Link to={`/u/${referrer.username}`} className={actionClass("outline", "mt-5 w-full")}>
              View profile
            </Link>
          </aside>
        )}
      </div>
    </AppPage>
  );
}
