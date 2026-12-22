import type { PublicReferrer } from "@/data/public-referrers";

export type SortKey = "speed" | "name";
export type FilterGroup = "company" | "role" | "skill" | "speed" | "active";
export type ListGroup = "company" | "role" | "skill";

export interface DirectoryFilters {
  q: string;
  company: string[];
  role: string[];
  skill: string[];
  /** Maximum average response time in hours, or null for any. */
  speed: number | null;
  active: boolean;
  sort: SortKey;
}

export const SPEED_OPTIONS: { value: number; label: string }[] = [
  { value: 4, label: "Within 4 hrs" },
  { value: 24, label: "Within 1 day" },
];

export const GROUP_LABEL: Record<FilterGroup | "q", string> = {
  company: "Company",
  role: "Role family",
  skill: "Skill",
  speed: "Response speed",
  active: "Active Referrer",
  q: "Search",
};

export function readFilters(params: URLSearchParams): DirectoryFilters {
  const speed = Number(params.get("speed"));
  return {
    q: params.get("q") ?? "",
    company: params.getAll("company"),
    role: params.getAll("role"),
    skill: params.getAll("skill"),
    speed: SPEED_OPTIONS.some((option) => option.value === speed) ? speed : null,
    active: params.get("active") === "1",
    sort: params.get("sort") === "name" ? "name" : "speed",
  };
}

/** Serializes filters, leaving out defaults so shared links stay short. */
export function writeFilters(filters: DirectoryFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  for (const value of filters.company) params.append("company", value);
  for (const value of filters.role) params.append("role", value);
  for (const value of filters.skill) params.append("skill", value);
  if (filters.speed !== null) params.set("speed", String(filters.speed));
  if (filters.active) params.set("active", "1");
  if (filters.sort !== "speed") params.set("sort", filters.sort);
  return params;
}

export function matchesQuery(referrer: PublicReferrer, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [referrer.name, referrer.title, referrer.fullTitle, referrer.company, referrer.bio, referrer.roleFamily, ...referrer.tags]
    .join(" ")
    .toLowerCase();
  return needle.split(/\s+/).every((word) => haystack.includes(word));
}

/** `skip` leaves one group out, which gives the faceted count for that group's options. */
export function matchesFilters(referrer: PublicReferrer, filters: DirectoryFilters, skip?: FilterGroup) {
  if (skip !== "company" && filters.company.length && !filters.company.includes(referrer.company)) return false;
  if (skip !== "role" && filters.role.length && !filters.role.includes(referrer.roleFamily)) return false;
  if (skip !== "skill" && filters.skill.length && !filters.skill.some((skill) => referrer.tags.includes(skill))) return false;
  if (skip !== "speed" && filters.speed !== null && (referrer.responseHours === null || referrer.responseHours > filters.speed)) return false;
  if (skip !== "active" && filters.active && !referrer.activeReferrer) return false;
  return matchesQuery(referrer, filters.q);
}

export function sortReferrers(list: PublicReferrer[], sort: SortKey) {
  return [...list].sort((a, b) =>
    sort === "name" ? a.name.localeCompare(b.name) : (a.responseHours ?? Infinity) - (b.responseHours ?? Infinity) || a.name.localeCompare(b.name),
  );
}

export function toggleIn(filters: DirectoryFilters, group: ListGroup, value: string): DirectoryFilters {
  const current = filters[group];
  return { ...filters, [group]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] };
}

export interface FilterChip {
  group: FilterGroup | "q";
  value: string;
  label: string;
}

export function chipsOf(filters: DirectoryFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.q.trim()) chips.push({ group: "q", value: filters.q.trim(), label: `“${filters.q.trim()}”` });
  for (const value of filters.company) chips.push({ group: "company", value, label: value });
  for (const value of filters.role) chips.push({ group: "role", value, label: value });
  for (const value of filters.skill) chips.push({ group: "skill", value, label: value });
  if (filters.speed !== null) {
    chips.push({ group: "speed", value: String(filters.speed), label: SPEED_OPTIONS.find((o) => o.value === filters.speed)?.label ?? "" });
  }
  if (filters.active) chips.push({ group: "active", value: "1", label: "Active Referrer only" });
  return chips;
}

export function withoutChip(filters: DirectoryFilters, chip: FilterChip): DirectoryFilters {
  switch (chip.group) {
    case "q":
      return { ...filters, q: "" };
    case "speed":
      return { ...filters, speed: null };
    case "active":
      return { ...filters, active: false };
    default:
      return { ...filters, [chip.group]: filters[chip.group].filter((item) => item !== chip.value) };
  }
}

export const EMPTY_FILTERS: DirectoryFilters = { q: "", company: [], role: [], skill: [], speed: null, active: false, sort: "speed" };
