import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "@/lib/auth-context";
import type { DirectoryPage as Page } from "@/lib/directory-api";

const loadDirectory = vi.fn();
vi.mock("@/components/ui/ad-slot", () => ({ AdSlot: () => null }));
vi.mock("@/lib/directory-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/directory-api")>()),
  loadDirectory: (query: string) => loadDirectory(query),
}));

const { DirectoryPage } = await import("./directory-page");

const auth: AuthState = {
  user: null, loading: false, signedIn: false, role: "seeker", verified: false, verifiedDomain: "",
  pendingProfile: null, signIn: vi.fn(), completeProfile: vi.fn(), signOut: vi.fn(), refreshSession: vi.fn(),
};

function result(page = 1, sample = false): Page {
  return {
    items: [{ username: "person", name: "Person", title: "Engineer", fullTitle: "Engineer", company: "Acme", bio: "", about: "", tags: [], roleFamily: "Engineering", response: "Not available", responseHours: null, verified: !sample, verifiedDomain: sample ? "" : "acme.com", openToReferring: true, activeReferrer: false, whoCanRequest: "members", linkedin: "", sample }],
    total: 41, company_count: 2, page, page_size: 20, total_pages: 3, has_previous: page > 1, has_next: page < 3,
    facets: { company: [{ value: "Acme", count: 35 }, { value: "Beta", count: 6 }], role: [], skill: [], speed: [{ value: null, count: 41 }, { value: 4, count: 12 }, { value: 24, count: 20 }], active: { count: 7 } },
  };
}

function Location() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output aria-label="Current URL">{location.search}</output><button onClick={() => navigate(-1)}>Browser back</button></>;
}

function mount(path = "/directory") {
  render(<MemoryRouter initialEntries={[path]}><AuthContext.Provider value={auth}><DirectoryPage /><Location /></AuthContext.Provider></MemoryRouter>);
}

function mockPages(sample = false) {
  loadDirectory.mockImplementation(async (query: string) => result(Number(new URLSearchParams(query).get("page") ?? 1), sample));
}

afterEach(() => { cleanup(); loadDirectory.mockReset(); });

it("shows full-result facet counts and paginates using the URL", async () => {
  mockPages(); mount();
  await screen.findByText(/Page 1 of 3/);
  const checkbox = screen.getAllByRole("checkbox", { name: /Acme/ })[0];
  expect(checkbox.closest("label")?.textContent).toContain("35");
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(/Page 2 of 3/);
  expect(screen.getByLabelText("Current URL").textContent).toContain("page=2");
  expect(String(loadDirectory.mock.calls.at(-1)?.[0])).toContain("page=2");
  await userEvent.click(screen.getByRole("button", { name: "Browser back" }));
  await screen.findByText(/Page 1 of 3/);
});

it("resets pagination on filters, search, and sort changes", async () => {
  mockPages(); mount("/directory?page=3");
  await screen.findByText(/Page 3 of 3/);
  await userEvent.click(screen.getAllByRole("checkbox", { name: /Acme/ })[0]);
  await screen.findByText(/Page 1 of 3/);
  expect(screen.getByLabelText("Current URL").textContent).toContain("company=Acme");
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(/Page 2 of 3/);
  await userEvent.type(screen.getByRole("textbox", { name: "Search by company, role, skill, or name" }), "python");
  await waitFor(() => expect(screen.getByLabelText("Current URL").textContent).toContain("q=python"));
  await screen.findByText(/Page 1 of 3/);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(/Page 2 of 3/);
  await userEvent.selectOptions(screen.getByLabelText("Sort referrers"), "name");
  await screen.findByText(/Page 1 of 3/);
  expect(screen.getByLabelText("Current URL").textContent).toContain("sort=name");
});

it("uses result totals in the mobile filter sheet", async () => {
  mockPages(); mount();
  await screen.findByText(/Page 1 of 3/);
  await userEvent.click(screen.getByRole("button", { name: "Filters" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("button", { name: "Show 41 referrers" })).toBeTruthy();
  expect(within(dialog).getByRole("checkbox", { name: /Beta/ }).closest("label")?.textContent).toContain("6");
});

it("labels sample profiles instead of showing them as verified", async () => {
  mockPages(true); mount();
  await screen.findByText(/Page 1 of 3/);
  expect(screen.getByText("Sample profile")).toBeTruthy();
  expect(screen.queryByRole("img", { name: /Verified employee/ })).toBeNull();
});
