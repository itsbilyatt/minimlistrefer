import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { ReferralRow, RequestRow } from "@/components/app/rows";
import { AdSlot } from "@/components/ui/ad-slot";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonList, SkeletonStats } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/app-store";
import { useAuth } from "@/lib/auth-context";
import { actionClass, panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

function Stat({ label, value, to }: { label: string; value: number; to: string }) {
  return (
    <Link to={to} className={cn(panelClass, "block p-5 transition-colors duration-150 hover:border-line")}>
      <p className="font-mono text-3xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-sm text-dim">{label}</p>
    </Link>
  );
}

function ListPanel({
  title,
  viewAllTo,
  empty,
  children,
}: {
  title: string;
  viewAllTo: string;
  empty: ReactNode;
  children: ReactNode[];
}) {
  return (
    <section className={panelClass}>
      <div className="flex items-center justify-between border-b border-edge px-4">
        <h2 className="text-sm font-semibold tracking-tight text-white">{title}</h2>
        <Link
          to={viewAllTo}
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline decoration-dim underline-offset-4 transition-colors duration-150 hover:text-white"
        >
          View all
        </Link>
      </div>
      {children.length > 0 ? (
        <div className="divide-y divide-edge">{children}</div>
      ) : (
        <div className="px-4 py-8 text-center text-sm text-dim">{empty}</div>
      )}
    </section>
  );
}

export function DashboardPage() {
  const { role, user } = useAuth();
  const { referrals, state, reload: retry } = useAppStore();

  const firstName = user?.name.split(" ")[0] ?? "there";
  const isEmployee = role === "employee";
  const pendingIncoming = referrals.filter((item) => item.status === "pending");
  const referralsMade = referrals.filter((item) => item.status === "referred");

  return (
    <AppPage
      title={`Welcome back, ${firstName}`}
      description={
        isEmployee
          ? "Track the referrals you asked for and the ones people asked of you."
          : "Track the referrals you asked for."
      }
      actions={
        <>
          <Link to="/directory" className={actionClass("primary")}>
            Browse Directory
          </Link>
          <Link to="/settings/profile" className={actionClass("outline")}>
            Edit Profile
          </Link>
        </>
      }
    >
      {state.status === "loading" && (
        <div className="space-y-8">
          <SkeletonStats count={isEmployee ? 4 : 2} />
          <div className="grid gap-6 lg:grid-cols-2">
            <SkeletonList rows={3} label="Loading recent requests" />
            {isEmployee && <SkeletonList rows={3} label="Loading incoming requests" />}
          </div>
        </div>
      )}

      {state.status === "error" && <InlineError message="We couldn't load your dashboard." onRetry={retry} />}

      {state.status === "ready" && (
        <>
          <div className={cn("grid grid-cols-2 gap-4", isEmployee && "lg:grid-cols-4")}>
            <Stat label="Requests sent" value={state.data.length} to="/requests" />
            <Stat
              label="Accepted or referred"
              value={state.data.filter((item) => item.status === "accepted" || item.status === "referred").length}
              to="/requests"
            />
            {isEmployee && (
              <>
                <Stat label="Awaiting your reply" value={pendingIncoming.length} to="/referrals" />
                <Stat label="Referrals you made" value={referralsMade.length} to="/referrals" />
              </>
            )}
          </div>

          <div className={cn("mt-8 grid gap-6", isEmployee && "lg:grid-cols-2")}>
            <ListPanel
              title="Recent requests"
              viewAllTo="/requests"
              empty={
                <>
                  <p>You haven&apos;t sent any requests yet.</p>
                  <Link to="/directory" className={actionClass("outline", "mt-4")}>
                    Find a referrer
                  </Link>
                </>
              }
            >
              {state.data.slice(0, 3).map((request) => (
                <RequestRow key={request.id} request={request} />
              ))}
            </ListPanel>

            {isEmployee && (
              <ListPanel title="Needs your reply" viewAllTo="/referrals" empty="No requests are waiting for you.">
                {pendingIncoming.slice(0, 3).map((referral) => (
                  <ReferralRow key={referral.id} referral={referral} />
                ))}
              </ListPanel>
            )}
          </div>

          <AdSlot className="mt-8" />
        </>
      )}
    </AppPage>
  );
}
