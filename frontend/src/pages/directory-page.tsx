import { ListFilter, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FilterPanel } from "@/components/directory/filter-panel";
import { ReferrerRow } from "@/components/directory/referrer-row";
import { AdSlot } from "@/components/ui/ad-slot";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonList } from "@/components/ui/skeleton";
import { EMPTY_FACETS } from "@/lib/directory-api";
import { useDirectory } from "@/lib/use-directory";
import { useAuth } from "@/lib/auth-context";
import {
  EMPTY_FILTERS,
  chipsOf,
  readFilters,
  withoutChip,
  writeFilters,
  type DirectoryFilters,
  type SortKey,
} from "@/lib/directory-filters";
import { actionClass, inputClass, panelClass } from "@/lib/public-ui";
import { requestBlockReason } from "@/lib/request-access";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 250;

export function DirectoryPage() {
  const auth = useAuth();
  const { signedIn } = auth;
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 10000 ? rawPage : 1;
  const query = writeFilters(filters);
  query.set("page", String(page));
  const state = useDirectory(query.toString());
  const retry = state.retry;
  const total = state.data?.total ?? 0;
  const facets = state.data?.facets ?? EMPTY_FACETS;

  // The URL owns committed filters and pagination; typing only changes a short-lived draft.
  const [draft, setDraft] = useState(filters.q);
  const searchKey = params.toString();
  const [syncedSearch, setSyncedSearch] = useState(searchKey);
  if (searchKey !== syncedSearch) {
    setSyncedSearch(searchKey);
    setDraft(filters.q);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Browser Back must cancel pending typing, not let it overwrite the restored URL.
  useEffect(() => () => clearTimeout(timer.current), [searchKey]);

  // "/" focuses the search box, unless the user is already typing somewhere.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function update(next: DirectoryFilters, replace = false) {
    clearTimeout(timer.current);
    setDraft(next.q.trim());
    setParams(writeFilters(next), { replace }); // A filter/sort change resets pagination.
  }

  function changePage(nextPage: number) {
    clearTimeout(timer.current);
    setDraft(filters.q);
    const next = writeFilters(filters);
    if (nextPage > 1) next.set("page", String(nextPage));
    setParams(next);
  }

  function onSearch(value: string) {
    setDraft(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ ...filters, q: value }, true), SEARCH_DEBOUNCE_MS);
  }

  function clearSearch() {
    update({ ...filters, q: "" }, true);
    searchRef.current?.focus();
  }

  const visible = state.data?.items ?? [];
  const chips = chipsOf(filters);
  const filtered = chips.length > 0;

  return (
    <>
      <title>Directory | minimalistrefer</title>
      <meta
        name="description"
        content="Browse verified employees who are open to referring candidates. Free for job seekers and employees."
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Find a verified referrer open to internal referrals
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-dim">
          Free for candidates and employees. Funded by native ads that cover server and OTP costs. Referrers earn their
          company&apos;s internal bonus.
        </p>

        <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
          {/* Filter rail: sticky on desktop. Under 1024px the same controls open in a bottom sheet. */}
          <aside aria-label="Filters" className="hidden lg:block">
            <div className="sticky top-16 max-h-[calc(100dvh-5rem)] overflow-y-auto pr-1">
              <FilterPanel filters={filters} facets={facets} loading={state.status === "loading"} onChange={update} idPrefix="rail" />
            </div>
          </aside>

          <section aria-label="Referrers" className="min-w-0">
            <div role="search" className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <label htmlFor="directory-search" className="sr-only">
                  Search by company, role, skill, or name
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim"
                />
                <input
                  ref={searchRef}
                  id="directory-search"
                  // Plain text input: the browser's native clear "x" is inconsistent, so there is an explicit button.
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  value={draft}
                  maxLength={200}
                  onChange={(event) => onSearch(event.target.value)}
                  onKeyDown={(event) => event.key === "Escape" && draft && clearSearch()}
                  placeholder="Search by company, role, skill, or name  ( / )"
                  className={cn(inputClass, "bg-card pl-10 pr-11")}
                />
                {draft && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                    className="absolute right-0 top-0 flex size-11 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  aria-haspopup="dialog"
                  className={actionClass("outline", "flex-1 lg:hidden")}
                >
                  <ListFilter className="size-4" aria-hidden="true" />
                  Filters
                  {filtered && <span className="font-mono text-xs text-dim">{chips.length}</span>}
                </button>

                <div className="flex-1 sm:flex-none">
                  <label htmlFor="directory-sort" className="sr-only">
                    Sort referrers
                  </label>
                  <select
                    id="directory-sort"
                    value={filters.sort}
                    onChange={(event) => update({ ...filters, sort: event.target.value as SortKey })}
                    className={cn(inputClass, "bg-card sm:w-48")}
                  >
                    <option value="speed">Fastest response</option>
                    <option value="name">Name A to Z</option>
                  </select>
                </div>
              </div>
            </div>

            {chips.length > 0 && (
              <ul aria-label="Active filters" className="mt-3 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <li key={`${chip.group}:${chip.value}`}>
                    <button
                      type="button"
                      onClick={() => update(withoutChip(filters, chip))}
                      aria-label={`Remove filter ${chip.label}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line px-2 font-mono text-xs text-ink transition-colors duration-150 hover:border-dim"
                    >
                      <span className="max-w-48 truncate">{chip.label}</span>
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => update({ ...EMPTY_FILTERS, sort: filters.sort })}
                    className="inline-flex min-h-9 items-center px-2 text-xs text-dim underline underline-offset-4 transition-colors duration-150 hover:text-white"
                  >
                    Clear filters
                  </button>
                </li>
              </ul>
            )}

            <p aria-live="polite" className="mt-4 text-sm text-dim">
              <span className="font-mono">{state.status === "ready" ? total : "…"}</span>{" "}
              {total === 1 ? "referrer" : "referrers"}
              {filtered ? " match your filters" : " listed"}
              <span className="ml-2 hidden text-xs sm:inline">
                Referrers choose who they refer. No spam, one request per role.
              </span>
            </p>

            <h2 className="sr-only">Referrers</h2>
            <div className="mt-3">
              {state.status === "loading" && <SkeletonList rows={6} label="Loading referrers" />}
              {state.status === "error" && <InlineError message={state.error ?? "We couldn't load the directory."} onRetry={retry} />}

              {state.status === "ready" &&
                (visible.length > 0 ? (
                  <ul className={cn(panelClass, "divide-y divide-edge overflow-hidden")}>
                    {visible.map((referrer) => {
                      const blocked = signedIn && requestBlockReason(referrer, auth) !== undefined;
                      const requestPath = `/u/${referrer.username}/request`;
                      return (
                        <ReferrerRow
                          key={referrer.username}
                          referrer={referrer}
                          requestTo={signedIn && !blocked ? requestPath : undefined}
                          signInState={signedIn ? undefined : requestPath}
                        />
                      );
                    })}
                  </ul>
                ) : (
                  <div className={cn(panelClass, "p-8 text-center")}>
                    <p className="text-base font-semibold tracking-tight text-white">No referrers match these filters</p>
                    <p className="mt-2 text-sm text-dim">Try removing a filter or searching for something broader.</p>
                    <button
                      type="button"
                      onClick={() => {
                        clearTimeout(timer.current);
                        setDraft("");
                        update({ ...EMPTY_FILTERS, sort: filters.sort });
                      }}
                      className={actionClass("outline", "mt-4")}
                    >
                      Clear filters
                    </button>
                  </div>
                ))}
            </div>

            {state.status === "ready" && state.data && (total > 0 || page > 1) && (
              <nav aria-label="Directory pagination" className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p aria-live="polite" className="text-sm text-dim">
                  Page {page} of {Math.max(1, state.data.total_pages)} · {total} results
                </p>
                <div className="flex gap-2">
                  {page > Math.max(1, state.data.total_pages) && <button type="button" onClick={() => changePage(1)} className={actionClass("outline")}>First page</button>}
                  <button type="button" disabled={!state.data.has_previous} onClick={() => changePage(page - 1)} className={actionClass("outline")}>Previous</button>
                  <button type="button" disabled={!state.data.has_next} onClick={() => changePage(page + 1)} className={actionClass("outline")}>Next</button>
                </div>
              </nav>
            )}
            <AdSlot className="mt-6" />

            {!signedIn && (
              <aside className={cn(panelClass, "mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between")}>
                <p className="text-base font-semibold tracking-tight text-white">Sign in to send referral requests</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link to="/signin" className={actionClass("primary")}>
                    Sign in
                  </Link>
                  <Link to="/signup" className={actionClass("outline")}>
                    Create account
                  </Link>
                </div>
              </aside>
            )}
          </section>
        </div>
      </div>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent title="Filters" placement="bottom-sheet">
          <div className="mt-4">
            <FilterPanel filters={filters} facets={facets} loading={state.status === "loading"} onChange={update} idPrefix="sheet" />
          </div>
          <div className="sticky bottom-0 -mx-4 mt-4 border-t border-edge bg-card px-4 pt-3">
            <button type="button" onClick={() => setSheetOpen(false)} className={actionClass("primary", "w-full")}>
              Show <span className="font-mono">{state.status === "ready" ? total : "..."}</span> {total === 1 ? "referrer" : "referrers"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
