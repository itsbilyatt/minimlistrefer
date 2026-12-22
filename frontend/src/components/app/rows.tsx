import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/public/avatar";
import type { IncomingReferral, RequestStatus, SentRequest } from "@/data/app-data";
import { StatusBadge } from "./status-badge";

/**
 * Two-line row. The title may wrap to two lines, and the status badge sits under the subtitle below 1024px
 * so neither is squeezed at 320px. From 1024px the badge moves to the right edge.
 */
function Row({
  to,
  name,
  title,
  subtitle,
  status,
  meta,
}: {
  to: string;
  name: string;
  title: string;
  subtitle: string;
  status: RequestStatus;
  /** Mono metadata such as an id and date. */
  meta: string;
}) {
  return (
    <Link
      to={to}
      className="flex min-h-16 items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-white/5 lg:items-center"
    >
      <Avatar name={name} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-sm font-medium text-white" title={title}>
          {title}
        </p>
        <p className="mt-0.5 break-words text-sm text-dim lg:truncate">{subtitle}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 lg:hidden">
          <StatusBadge status={status} />
          <span className="font-mono text-xs text-dim">{meta}</span>
        </div>
      </div>
      <span className="hidden shrink-0 items-center gap-3 lg:flex">
        <span className="font-mono text-xs text-dim">{meta}</span>
        <StatusBadge status={status} />
      </span>
      <ChevronRight className="mt-3 size-4 shrink-0 text-dim max-lg:hidden lg:mt-0" aria-hidden="true" />
    </Link>
  );
}

/** A request the current user sent. Links to the request detail page. */
export function RequestRow({ request }: { request: SentRequest }) {
  const referrer = request.referrer;
  const name = referrer?.name ?? request.referrerUsername;

  return (
    <Row
      to={`/requests/${request.id}`}
      name={name}
      title={`${request.role}${referrer ? ` · ${referrer.company}` : ""}`}
      subtitle={`To ${name}`}
      status={request.status}
      meta={`${request.id} · ${request.sentAt}`}
    />
  );
}

/** A request the current user received. Links to the referral detail page. */
export function ReferralRow({ referral, status }: { referral: IncomingReferral; status?: RequestStatus }) {
  return (
    <Row
      to={`/referrals/${referral.id}`}
      name={referral.candidateName}
      title={`${referral.candidateName} · ${referral.role}`}
      subtitle={referral.candidateHeadline}
      status={status ?? referral.status}
      meta={`${referral.id} · ${referral.receivedAt}`}
    />
  );
}
