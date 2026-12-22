import { CircleCheck, Info } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { PrivacyNote, ResponseTime } from "@/components/app/response-time";
import { StickyActionBar } from "@/components/app/sticky-action-bar";
import { Avatar } from "@/components/public/avatar";
import { VerifiedBadge } from "@/components/public/verified-badge";
import { useAppStore } from "@/lib/app-store";
import { usePublicReferrer } from "@/lib/use-directory";
import { useAuth } from "@/lib/auth-context";
import { actionClass, linkClass, panelClass, sectionLabelClass, tagClass } from "@/lib/public-ui";
import { BLOCK_MESSAGE, requestBlockReason } from "@/lib/request-access";
import { cn } from "@/lib/utils";

export function ProfilePage() {
  const { username } = useParams();
  const auth = useAuth();
  const { ownProfile } = useAppStore();
  const own = username === auth.user?.username;
  const remote = usePublicReferrer(username, !own);
  const referrer = own ? ownProfile : remote.data;
  if (!own && remote.status !== "ready") return <p role="status" className="p-6">{remote.status === "error" ? remote.error : "Loading profile..."} <button className="underline" onClick={remote.retry}>Retry</button></p>;

  if (!referrer) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <title>Profile not found | minimalistrefer</title>
        <section className={cn(panelClass, "w-full max-w-md p-8 text-center")}>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Profile not found</h1>
          <p className="mt-2 break-words text-sm leading-relaxed text-dim">
            We couldn&apos;t find @{username}. The profile may have moved or never existed.
          </p>
          <Link to="/directory" className={actionClass("primary", "mt-6")}>
            Browse the directory
          </Link>
        </section>
      </div>
    );
  }

  const { signedIn } = auth;
  const firstName = referrer.name.split(" ")[0];
  const isOwn = referrer.username === auth.user?.username;
  const block = requestBlockReason(referrer, auth);
  const requestPath = `/u/${referrer.username}/request`;
  const verification = referrer.sample ? "sample" : referrer.verified ? "verified" : "unverified";

  /** One CTA, rendered in the sidebar (desktop) and the sticky bar (mobile), so both stay in sync. */
  const cta = !signedIn ? (
    <Link to="/signin" state={{ from: { pathname: requestPath } }} className={actionClass("primary")}>
      Sign in to request
    </Link>
  ) : isOwn ? (
    <Link to="/settings/profile" className={actionClass("outline")}>
      Edit profile
    </Link>
  ) : block ? (
    <button type="button" disabled aria-describedby="request-blocked" className={actionClass("primary")}>
      Request referral
    </button>
  ) : (
    <Link to={requestPath} className={actionClass("primary")}>
      Request referral
    </Link>
  );

  return (
    <>
      <title>{`${referrer.name}, ${referrer.fullTitle} at ${referrer.company} | minimalistrefer`}</title>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 max-lg:pb-28 sm:px-6 sm:py-14 lg:grid-cols-[1fr_360px]">
        <section aria-label="Profile" className="min-w-0">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar name={referrer.name} size="lg" ring />
            <div className="min-w-0">
              <h1 className="break-words text-3xl font-semibold tracking-tight text-white">{referrer.name}</h1>
              <p className="mt-1 break-words text-sm text-ink/80">{referrer.fullTitle}</p>
              <p className="break-words text-sm text-ink/80">{referrer.company}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <VerifiedBadge
              state={verification}
              domain={referrer.verified ? referrer.verifiedDomain : undefined}
            />
            {referrer.openToReferring && (
              <span className={tagClass}>
                <CircleCheck className="size-3" aria-hidden="true" />
                Open to referring
              </span>
            )}
            <ResponseTime value={referrer.response} />
          </div>

          {referrer.sample && (
            <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-dim">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Sample profile, generated to show how minimalistrefer works. The person and company are fictional.
            </p>
          )}
          {referrer.linkedin.startsWith("https://") && (
            <a
              href={referrer.linkedin}
              target="_blank"
              rel="noreferrer"
              className={cn("mt-4 inline-flex min-h-11 items-center text-sm", linkClass)}
            >
              LinkedIn profile
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}

          <hr className="my-6 border-edge" />

          <h2 className={sectionLabelClass}>About</h2>
          <p className="mt-3 max-w-prose break-words text-sm leading-relaxed text-ink/80">{referrer.about}</p>

          <h2 className={cn(sectionLabelClass, "mt-8")}>Referring for</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {referrer.tags.map((tag) => (
              <li key={tag} className={cn(tagClass, "max-w-full break-all")}>
                {tag}
              </li>
            ))}
          </ul>
        </section>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className={cn(panelClass, "p-6")}>
            <h2 className="text-lg font-semibold tracking-tight text-white">
              {isOwn ? "Your profile" : "Request a referral"}
            </h2>

            {!signedIn && (
              <p className="mt-2 text-sm leading-relaxed text-ink/80">Sign in to send {firstName} a referral request.</p>
            )}
            {signedIn && !isOwn && !block && (
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                Tell {firstName} about the role you&apos;re targeting. Referrers choose who they refer. No spam, one
                request per role.
              </p>
            )}
            {isOwn && (
              <p className="mt-2 text-sm leading-relaxed text-ink/80">This is how other members see you.</p>
            )}
            {signedIn && !isOwn && block && (
              <p id="request-blocked" className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink/80">
                <Info className="mt-0.5 size-4 shrink-0 text-dim" aria-hidden="true" />
                {BLOCK_MESSAGE[block]}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3 max-lg:hidden [&>*]:w-full">
              {cta}
              {!signedIn && (
                <Link to="/signup" className={actionClass("outline")}>
                  Create a free account
                </Link>
              )}
            </div>

            <PrivacyNote className="mt-4">{`Your email stays private until ${firstName} accepts.`}</PrivacyNote>
          </div>
        </aside>
      </div>

      <StickyActionBar label="Profile actions">{cta}</StickyActionBar>
    </>
  );
}
