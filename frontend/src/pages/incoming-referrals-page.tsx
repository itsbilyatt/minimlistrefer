import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { FilterTabs, type FilterOption } from "@/components/app/filter-tabs";
import { ReferralRow } from "@/components/app/rows";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonList } from "@/components/ui/skeleton";
import { STATUS_LABEL, type RequestStatus } from "@/data/app-data";
import { useAppStore } from "@/lib/app-store";
import { useAuth } from "@/lib/auth-context";
import { actionClass, panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

type Filter = "all" | RequestStatus;

const STATUSES: RequestStatus[] = ["pending", "accepted", "referred", "declined"];

export function IncomingReferralsPage() {
  const { role } = useAuth();
  const { referrals } = useAppStore();
  const [filter, setFilter] = useState<Filter>("pending");
  const { state, reload: retry } = useAppStore();

  // Job seekers can't receive requests. Send them somewhere useful instead of an empty page.
  if (role !== "employee") return <Navigate to="/requests" replace />;

  const options: FilterOption<Filter>[] = [
    { value: "all", label: "All", count: referrals.length },
    ...STATUSES.map((status) => ({
      value: status,
      label: STATUS_LABEL[status],
      count: referrals.filter((referral) => referral.status === status).length,
    })),
  ];
  const visible = referrals.filter((referral) => filter === "all" || referral.status === filter);

  return (
    <AppPage
      title="Incoming Requests"
      description="Candidates asking you for a referral. You choose who to refer, and you can decline any request."
    >
      {state.status === "loading" && <SkeletonList rows={5} label="Loading incoming requests" />}
      {state.status === "error" && <InlineError message="We couldn't load incoming requests." onRetry={retry} />}

      {state.status === "ready" && (
        <>
          <FilterTabs label="Filter incoming requests by status" options={options} value={filter} onChange={setFilter} />

          <p aria-live="polite" className="mt-4 text-sm text-dim">
            <span className="font-mono">{visible.length}</span> {visible.length === 1 ? "request" : "requests"}
            {filter === "all" ? "" : ` ${STATUS_LABEL[filter].toLowerCase()}`}
          </p>

          {visible.length > 0 ? (
            <div className={cn(panelClass, "mt-3 divide-y divide-edge overflow-hidden")}>
              {visible.map((referral) => (
                <ReferralRow key={referral.id} referral={referral} />
              ))}
            </div>
          ) : referrals.length === 0 ? (
            <div className={cn(panelClass, "mt-3 p-8 text-center")}>
              <p className="text-base font-semibold tracking-tight text-white">No requests yet</p>
              <p className="mt-2 text-sm leading-relaxed text-dim">
                Candidates can ask you for a referral once your profile is listed in the directory.
              </p>
              <Link to="/settings/privacy" className={actionClass("outline", "mt-4")}>
                Check your listing
              </Link>
            </div>
          ) : (
            <div className={cn(panelClass, "mt-3 p-8 text-center")}>
              <p className="text-sm text-ink/80">
                No {filter === "all" ? "" : `${STATUS_LABEL[filter].toLowerCase()} `}requests.
              </p>
              <button type="button" onClick={() => setFilter("all")} className={actionClass("outline", "mt-4")}>
                Show all requests
              </button>
            </div>
          )}
        </>
      )}
    </AppPage>
  );
}
