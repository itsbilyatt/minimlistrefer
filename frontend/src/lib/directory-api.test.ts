import { expect, it, vi } from "vitest";
import type { PublicReferrer } from "@/data/public-referrers";
import { EMPTY_FILTERS } from "./directory-filters";

const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn(), maybeSingle: vi.fn() };
for (const key of ["select", "eq", "order"] as const) query[key].mockReturnValue(query);
const from = vi.fn(() => query);
vi.mock("./backend", () => ({ backend: () => ({ from }) }));

const { loadDirectory, loadPublicReferrer, pageOf, responseLabel, toPublicReferrer } = await import("./directory-api");

const row = {
  username: "ada", full_name: "Ada Okafor", company: "Quillstack", email_domain: "example.com", verified: false,
  title: "Data Engineer", full_title: "Data Engineer at Quillstack", bio: "Bio", about: "About",
  tags: ["Python", "SQL"], role_family: "Data" as const, response_hours: 4, open_to_referring: true,
  active_referrer: true, who_can_request: "seekers" as const, linkedin: null, is_sample: true,
};

function referrer(overrides: Partial<PublicReferrer>): PublicReferrer {
  return { ...toPublicReferrer(row), ...overrides };
}

it("reads only the public columns, never id or email", async () => {
  query.limit.mockResolvedValueOnce({ data: [row], error: null });
  await loadDirectory("");
  expect(from).toHaveBeenCalledWith("referrer_directory");
  const columns = String(query.select.mock.calls[0][0]).split(", ");
  expect(columns).not.toContain("id");
  expect(columns).not.toContain("email");
  expect(columns).not.toContain("created_at");
});

it("never shows a domain for an unverified or sample profile", () => {
  expect(toPublicReferrer(row)).toMatchObject({ sample: true, verified: false, verifiedDomain: "", response: "< 4 hrs", linkedin: "" });
  expect(toPublicReferrer({ ...row, is_sample: false, verified: true, email_domain: "acme.com" }).verifiedDomain).toBe("acme.com");
});

it.each([[null, "Not available"], [2, "< 2 hrs"], [24, "< 1 day"], [48, "< 2 days"]])("labels %s hours as %s", (hours, label) => {
  expect(responseLabel(hours)).toBe(label);
});

it("filters, pages and counts facets that ignore their own selection", () => {
  const all = [
    referrer({ username: "a", name: "A", company: "Quillstack", tags: ["Go"], responseHours: 2 }),
    referrer({ username: "b", name: "B", company: "Orbitwise", tags: ["Go", "SQL"], responseHours: 12 }),
    referrer({ username: "c", name: "C", company: "Orbitwise", tags: ["SQL"], responseHours: 48, activeReferrer: false }),
  ];
  const result = pageOf(all, { ...EMPTY_FILTERS, company: ["Orbitwise"] }, 1);
  expect(result.items.map((r) => r.username)).toEqual(["b", "c"]);
  expect(result.total).toBe(2);
  expect(result.facets.company).toEqual([{ value: "Orbitwise", count: 2 }, { value: "Quillstack", count: 1 }]);
  expect(result.facets.speed).toEqual([{ value: null, count: 2 }, { value: 4, count: 0 }, { value: 24, count: 1 }]);
  expect(result.facets.active.count).toBe(1);
});

it("splits results into pages of 20", () => {
  const all = Array.from({ length: 45 }, (_, i) => referrer({ username: `u${i}`, name: `User ${String(i).padStart(2, "0")}` }));
  const second = pageOf(all, { ...EMPTY_FILTERS, sort: "name" }, 2);
  expect(second.items).toHaveLength(20);
  expect(second.total_pages).toBe(3);
  expect(second.has_previous && second.has_next).toBe(true);
});

it("reports a load failure without exposing backend details", async () => {
  query.limit.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "permission denied for table profiles" } });
  await expect(loadDirectory("")).rejects.toThrow("We couldn't load the directory. Check your connection and try again.");
});

it("returns null for a username that is not listed", async () => {
  query.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
  await expect(loadPublicReferrer("Nobody")).resolves.toBeNull();
  expect(query.eq).toHaveBeenCalledWith("username", "nobody");
});
