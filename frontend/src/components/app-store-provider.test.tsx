import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "@/lib/auth-context";
import { useAppStore } from "@/lib/app-store";
import type { Workspace } from "@/lib/workspace-api";
import { AppStoreProvider } from "./app-store-provider";

// Both the directory and the workspace load from the Amplify backend; each is mocked here.
const loadDirectory = vi.hoisted(() => vi.fn());
const loadWorkspace = vi.hoisted(() => vi.fn());
const readAllNotifications = vi.hoisted(() => vi.fn());
vi.mock("@/lib/directory-api", () => ({ loadDirectory }));
vi.mock("@/lib/workspace-api", () => ({
  loadWorkspace, readAllNotifications, readNotification: vi.fn(), changeReferralStatus: vi.fn(),
}));

function workspace(name: string): Workspace {
  return {
    profile: { name, username: name.toLowerCase(), email: `${name}@example.com`, headline: "", company: "", bio: "", linkedin: "", referringFor: "", openToRefer: false, roleFamily: "" },
    ownProfile: { username: name.toLowerCase(), name, title: "", fullTitle: "", company: "", bio: "", about: "", response: "Not available", responseHours: null, tags: [], roleFamily: "", verified: false, verifiedDomain: "", openToReferring: false, activeReferrer: false, whoCanRequest: "members", linkedin: "", sample: false },
    privacy: { listed: true, showCompany: true, showResponse: true, showLinkedin: false, whoCanRequest: "members" },
    preferences: { emailNewRequest: true, emailReplies: true, emailDigest: false, appNewRequest: true, appReplies: true },
    requests: [], referrals: [], timelines: {}, notifications: [],
  };
}
function auth(name: string | null): AuthState {
  return {
    user: name ? { id: name, name, username: name.toLowerCase(), email: `${name}@example.com`, role: "seeker", verified: false, verified_domain: "" } : null,
    signedIn: name !== null, loading: false, role: "seeker", verified: false, verifiedDomain: "",
    pendingProfile: null, signIn: vi.fn(), completeProfile: vi.fn(), signOut: vi.fn(), refreshSession: vi.fn(),
  };
}
function Consumer() {
  const store = useAppStore();
  return <><h1>{store.profile?.name ?? "Guest"}</h1>
    <p>{store.requests.length} requests / {store.referrals.length} referrals / {store.unreadCount} unread</p>
    {store.notifications.map((note) => <p key={note.id}>{note.text}</p>)}
    <button onClick={() => void store.markAllRead()}>Read all</button></>;
}
function tree(name: string | null) {
  return <AuthContext.Provider value={auth(name)}><AppStoreProvider><Consumer /></AppStoreProvider></AuthContext.Provider>;
}
const emptyDirectory = { items: [], total: 0, company_count: 0, page: 1, page_size: 20, total_pages: 0, has_next: false, has_previous: false, facets: { company: [], role: [], skill: [], speed: [], active: { count: 0 } } };
beforeEach(() => { loadDirectory.mockResolvedValue(emptyDirectory); });
afterEach(() => { cleanup(); loadDirectory.mockReset(); loadWorkspace.mockReset(); readAllNotifications.mockReset(); });
it("shows the backend user and genuine empty states without demo records", async () => {
  loadWorkspace.mockResolvedValue(workspace("Alice"));
  render(tree("Alice"));
  await screen.findByRole("heading", { name: "Alice" });
  expect(screen.getByText("0 requests / 0 referrals / 0 unread")).toBeTruthy();
  expect(screen.queryByText(/Alex Morgan|Jordan Lee|Priya/)).toBeNull();
});
it("clears the previous account immediately and ignores its late response", async () => {
  let resolveAlice!: (data: Workspace) => void;
  loadWorkspace.mockReturnValueOnce(new Promise<Workspace>((resolve) => { resolveAlice = resolve; }));
  const view = render(tree("Alice"));
  await waitFor(() => expect(resolveAlice).toBeTypeOf("function"));
  loadWorkspace.mockResolvedValue(workspace("Bob"));
  view.rerender(tree("Bob"));
  await screen.findByRole("heading", { name: "Bob" });
  await act(async () => { resolveAlice(workspace("Alice")); });
  expect(screen.queryByRole("heading", { name: "Alice" })).toBeNull();
  expect(screen.getByRole("heading", { name: "Bob" })).toBeTruthy();
  view.rerender(tree(null));
  expect(screen.getByRole("heading", { name: "Guest" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Bob" })).toBeNull();
});
it("does not load private data for a signed-out visitor", async () => {
  render(tree(null));
  await waitFor(() => expect(loadDirectory).toHaveBeenCalled());
  expect(loadWorkspace).not.toHaveBeenCalled();
});
it("shows a retryable error rather than fictional or empty data on failure", async () => {
  loadWorkspace.mockRejectedValueOnce(new Error("Could not load your workspace."));
  render(tree("Alice"));
  await screen.findByRole("alert");
  expect(screen.queryByText("0 requests / 0 referrals / 0 unread")).toBeNull();
  loadWorkspace.mockResolvedValue(workspace("Alice"));
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByRole("heading", { name: "Alice" });
});
it("does not mark notifications read when persistence fails", async () => {
  const data = workspace("Alice");
  data.notifications = [{ id: "note-id", text: "Your own update", time: "2026-11-09", read: false, to: "/requests", audience: "all" }];
  loadWorkspace.mockResolvedValue(data);
  readAllNotifications.mockRejectedValue(new Error("Could not mark notifications read."));
  render(tree("Alice"));
  await screen.findByText("Your own update");
  await userEvent.click(screen.getByRole("button", { name: "Read all" }));
  await screen.findByRole("alert");
  expect(screen.getByText("0 requests / 0 referrals / 1 unread")).toBeTruthy();
});