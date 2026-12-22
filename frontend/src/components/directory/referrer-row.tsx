import { Banknote } from "lucide-react";
import { Link } from "react-router-dom";
import { ResponseTime } from "@/components/app/response-time";
import { Avatar } from "@/components/public/avatar";
import { VerifiedBadge } from "@/components/public/verified-badge";
import type { PublicReferrer } from "@/data/public-referrers";
import { actionClass, tagClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

const MAX_SKILLS = 3;

/**
 * Dense, table-like row: avatar initials, name, role, then mono badges (company, verified domain, response
 * speed, active referrer, up to 3 skills). Stacks into two lines below 1024px.
 * `requestTo` is the request form for members who can ask; `signInTo` sends visitors through sign in first.
 */
export function ReferrerRow({
  referrer,
  requestTo,
  signInState,
}: {
  referrer: PublicReferrer;
  /** Set when the signed-in viewer may send a request. */
  requestTo?: string;
  /** Set for signed-out visitors: the request path to return to after signing in. */
  signInState?: string;
}) {
  const profilePath = `/u/${referrer.username}`;
  const skills = referrer.tags.slice(0, MAX_SKILLS);

  return (
    <li className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:gap-4">
      <div className="flex min-w-0 items-center gap-3 lg:w-64 lg:shrink-0">
        <Avatar name={referrer.name} />
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight text-white" title={referrer.name}>
            <Link to={profilePath} className="transition-colors duration-150 hover:underline">
              {referrer.name}
            </Link>
          </h3>
          <p className="truncate text-sm text-dim" title={referrer.title}>
            {referrer.title}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        <span className={cn(tagClass, "max-w-full truncate")} title={referrer.company}>
          {referrer.company}
        </span>
        <VerifiedBadge state={referrer.sample ? "sample" : "verified"} domain={referrer.verifiedDomain} />
        <ResponseTime value={referrer.response} />
        {referrer.activeReferrer && (
          <span className={tagClass}>
            <Banknote className="size-3" aria-hidden="true" />
            Active Referrer
          </span>
        )}
        {skills.map((skill) => (
          <span key={skill} className={cn(tagClass, "max-w-full truncate text-dim")} title={skill}>
            {skill}
          </span>
        ))}
      </div>

      <div className="flex shrink-0 gap-2 max-lg:[&>*]:flex-1">
        {requestTo ? (
          <Link
            to={requestTo}
            aria-label={`Request referral from ${referrer.name}`}
            className={actionClass("primary", "min-h-11 px-3")}
          >
            Request referral
          </Link>
        ) : (
          <Link
            to="/signin"
            state={signInState ? { from: { pathname: signInState } } : undefined}
            aria-label={`Sign in to request a referral from ${referrer.name}`}
            className={actionClass("primary", "min-h-11 px-3")}
          >
            Request referral
          </Link>
        )}
        <Link to={profilePath} aria-label={`View profile of ${referrer.name}`} className={actionClass("ghost", "min-h-11 px-3")}>
          View profile
        </Link>
      </div>
    </li>
  );
}
