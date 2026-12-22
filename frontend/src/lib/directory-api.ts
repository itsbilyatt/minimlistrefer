import type { PublicReferrer, RoleFamily } from "@/data/public-referrers";
import { backend } from "./backend";
import { matchesFilters, readFilters, sortReferrers, type DirectoryFilters, type FilterGroup } from "./directory-filters";

export interface FacetOption { value: string; count: number }
export interface DirectoryFacets {
  company: FacetOption[]; role: FacetOption[]; skill: FacetOption[];
  speed: { value: number | null; count: number }[];
  active: { count: number };
}
export interface DirectoryPage {
  items: PublicReferrer[];
  total: number;
  company_count: number;
  page: number;
  page_size: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  facets: DirectoryFacets;
}

export const EMPTY_FACETS: DirectoryFacets = {
  company: [], role: [], skill: [], speed: [], active: { count: 0 },
};

export const PAGE_SIZE = 20;
/** The directory is filtered in the browser; this caps how many listed referrers one load reads. */
const MAX_LISTED = 1000;

// The referrer_directory view (see migrations/) applies each owner's privacy settings and has no id, email or created_at.
const LISTED_COLUMNS = [
  "username", "full_name", "company", "email_domain", "verified", "title", "full_title", "bio", "about",
  "tags", "role_family", "response_hours", "open_to_referring", "active_referrer", "who_can_request",
  "linkedin", "is_sample",
].join(", ");

export interface ListedRow {
  username: string;
  full_name: string;
  company: string | null;
  email_domain: string;
  verified: boolean;
  title: string | null;
  full_title: string | null;
  bio: string | null;
  about: string | null;
  tags: string[] | null;
  role_family: RoleFamily | null;
  response_hours: number | null;
  open_to_referring: boolean;
  active_referrer: boolean;
  who_can_request: "members" | "seekers";
  linkedin: string | null;
  is_sample: boolean;
}

export function responseLabel(hours: number | null) {
  if (hours === null) return "Not available";
  if (hours < 24) return `< ${hours} hrs`;
  if (hours === 24) return "< 1 day";
  return `< ${Math.round(hours / 24)} days`;
}

export function toPublicReferrer(row: ListedRow): PublicReferrer {
  return {
    username: row.username,
    name: row.full_name,
    title: row.title ?? "",
    fullTitle: row.full_title ?? row.title ?? "",
    company: row.company ?? "",
    bio: row.bio ?? "",
    response: responseLabel(row.response_hours),
    responseHours: row.response_hours,
    about: row.about ?? "",
    tags: row.tags ?? [],
    roleFamily: row.role_family ?? "",
    verified: row.verified,
    // A sample profile has no confirmed work email, so it never shows a domain.
    verifiedDomain: row.verified ? row.email_domain : "",
    openToReferring: row.open_to_referring,
    activeReferrer: row.active_referrer,
    whoCanRequest: row.who_can_request,
    linkedin: row.linkedin ?? "",
    sample: row.is_sample,
  };
}

function failed(): never {
  throw new Error("We couldn't load the directory. Check your connection and try again.");
}

/** Every listed referrer. Row level security returns only listed rows, whoever asks. */
async function loadListed(): Promise<PublicReferrer[]> {
  let result;
  try {
    result = await backend().from("referrer_directory").select(LISTED_COLUMNS)
      .eq("role", "employee").eq("open_to_referring", true).order("username").limit(MAX_LISTED);
  } catch {
    failed();
  }
  if (result.error) failed();
  return ((result.data ?? []) as unknown as ListedRow[]).map(toPublicReferrer);
}

function countBy(list: PublicReferrer[], values: (referrer: PublicReferrer) => string[]): FacetOption[] {
  const counts = new Map<string, number>();
  for (const referrer of list) {
    for (const value of new Set(values(referrer))) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value));
}

/** Filters, facets and pages the listed referrers the way the directory page expects. */
export function pageOf(all: PublicReferrer[], filters: DirectoryFilters, page: number): DirectoryPage {
  const without = (group: FilterGroup) => all.filter((referrer) => matchesFilters(referrer, filters, group));
  const matching = sortReferrers(all.filter((referrer) => matchesFilters(referrer, filters)), filters.sort);
  const total = matching.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const speedPool = without("speed");
  return {
    items: matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    company_count: new Set(matching.map((referrer) => referrer.company.toLowerCase()).filter(Boolean)).size,
    page,
    page_size: PAGE_SIZE,
    total_pages: totalPages,
    has_next: page < totalPages,
    has_previous: page > 1,
    facets: {
      company: countBy(without("company"), (referrer) => [referrer.company]),
      role: countBy(without("role"), (referrer) => [referrer.roleFamily]),
      skill: countBy(without("skill"), (referrer) => referrer.tags),
      speed: [null, 4, 24].map((value) => ({
        value,
        count: speedPool.filter((referrer) => value === null
          || (referrer.responseHours !== null && referrer.responseHours <= value)).length,
      })),
      active: { count: without("active").filter((referrer) => referrer.activeReferrer).length },
    },
  };
}

export async function loadDirectory(query = "", signal?: AbortSignal): Promise<DirectoryPage> {
  const params = new URLSearchParams(query);
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(rawPage) && rawPage >= 1 && rawPage <= 10000 ? rawPage : 1;
  const all = await loadListed();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return pageOf(all, readFilters(params), page);
}

/** One listed referrer, or null when the username is not listed (unknown, hidden or not a referrer). */
export async function loadPublicReferrer(username: string): Promise<PublicReferrer | null> {
  let result;
  try {
    result = await backend().from("referrer_directory").select(LISTED_COLUMNS)
      .eq("username", username.toLowerCase()).eq("role", "employee").eq("open_to_referring", true).maybeSingle();
  } catch {
    failed();
  }
  if (result.error) failed();
  return result.data ? toPublicReferrer(result.data as unknown as ListedRow) : null;
}
