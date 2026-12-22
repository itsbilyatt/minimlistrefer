import { useState } from "react";
import { Link } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { FilterTabs, type FilterOption } from "@/components/app/filter-tabs";
import { RequestRow } from "@/components/app/rows";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonList } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/app-store";
import { STATUS_LABEL, type RequestStatus, type SentRequest } from "@/data/app-data";
import { actionClass, panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

type Filter = "all" | RequestStatus;

const STATUSES: RequestStatus[] = ["pending", "accepted", "referred", "declined"];

export function MyRequestsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const { state, reload: retry } = useAppStore();

  return (
    <AppPage
      title="My Requests"
      description="Referral requests you sent to employees. Referrers choose who they refer, so replies can take a few days."
      actions={
        <Link to="/directory" className={actionClass("primary")}>
          Find a Referrer
        </Link>
      }
    >
      {state.status === "loading" && <SkeletonList rows={5} label="Loading your requests" />}
      {state.status === "error" && <InlineError message="We couldn't load your requests." onRetry={retry} />}

      {state.status === "ready" && (
        <Loaded requests={state.data} filter={filter} onFilter={setFilter} />
      )}
    </AppPage>
  );
}

function Loaded({
  requests,
  filter,
  onFilter,
}: {
  requests: SentRequest[];
  filter: Filter;
  onFilter: (filter: Filter) => void;
}) {
  const options: FilterOption<Filter>[] = [
    { value: "all", label: "All", count: requests.length },
    ...STATUSES.map((status) => ({
      value: status,
      label: STATUS_LABEL[status],
      count: requests.filter((request) => request.status === status).length,
    })),
  ];
  const visible = requests.filter((request) => filter === "all" || request.status === filter);

  return (
    <>
      <FilterTabs label="Filter requests by status" options={options} value={filter} onChange={onFilter} />

      <p aria-live="polite" className="mt-4 text-sm text-dim">
        <span className="font-mono">{visible.length}</span> {visible.length === 1 ? "request" : "requests"}
        {filter === "all" ? "" : ` ${STATUS_LABEL[filter].toLowerCase()}`}
      </p>

      {visible.length > 0 ? (
        <div className={cn(panelClass, "mt-3 divide-y divide-edge overflow-hidden")}>
          {visible.map((request) => (
            <RequestRow key={request.id} request={request} />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className={cn(panelClass, "mt-3 p-8 text-center")}>
          <p className="text-base font-semibold tracking-tight text-white">No requests yet</p>
          <p className="mt-2 text-sm leading-relaxed text-dim">
            Pick a verified employee at a company you want to join and send them a short note.
          </p>
          <Link to="/directory" className={actionClass("primary", "mt-4")}>
            Find a referrer
          </Link>
        </div>
      ) : (
        <div className={cn(panelClass, "mt-3 p-8 text-center")}>
          <p className="text-sm text-ink/80">
            No {filter === "all" ? "" : `${STATUS_LABEL[filter].toLowerCase()} `}requests.
          </p>
          <button type="button" onClick={() => onFilter("all")} className={actionClass("outline", "mt-4")}>
            Show all requests
          </button>
        </div>
      )}
    </>
  );
}
