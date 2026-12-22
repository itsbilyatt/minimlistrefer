import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeBackend, type FakeBackend } from "@/lib/fake-backend";

let fake: FakeBackend;
vi.mock("@/lib/backend", () => ({ backend: () => fake.client }));

const { AuthProvider } = await import("@/components/auth-provider");
const { RequireAuth } = await import("@/components/app/require-auth");
const { useAuth } = await import("@/lib/auth-context");
const { SignInPage } = await import("./signin-page");

const jane = { id: "user-1", email: "jane@acme.com", name: "Jane Doe" };
const profile = {
  id: "user-1", username: "jane", full_name: "Jane Doe", role: "employee" as const,
  company: "Acme", email_domain: "acme.com", verified: true,
};

function Dashboard() {
  const { user, role, verified, signOut } = useAuth();
  return <><h1>{user?.name}</h1><p>{role}:{String(verified)}</p>
    <button onClick={() => void signOut()}>Log out</button></>;
}

function mount(path = "/signin", state?: object) {
  render(<MemoryRouter initialEntries={[{ pathname: path, state }]}><AuthProvider><Routes>
    <Route path="/signin" element={<SignInPage />} />
    <Route path="/complete-profile" element={<h1>Finish your profile</h1>} />
    <Route element={<RequireAuth />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/requests" element={<><h1>Requests</h1><Dashboard /></>} />
    </Route>
  </Routes></AuthProvider></MemoryRouter>);
}

/** Makes the next sign-in succeed for Jane. */
function acceptSignIn() {
  fake.auth.signIn.email.mockImplementationOnce(async () => {
    fake.state.session = { user: jane };
    return { data: {}, error: null };
  });
}

async function fillAndSubmit(email = "jane@acme.com") {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), "  exact password  ");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

beforeEach(() => { fake = fakeBackend(); localStorage.clear(); });
afterEach(() => { cleanup(); localStorage.clear(); });

it("signs in by email, preserves password whitespace and loads the profile", async () => {
  fake.state.profile = profile;
  acceptSignIn();
  mount();
  await fillAndSubmit();
  await screen.findByRole("heading", { name: "Jane Doe" });
  expect(screen.getByText("employee:true")).toBeTruthy();
  expect(fake.auth.signIn.email).toHaveBeenCalledWith({ email: "jane@acme.com", password: "  exact password  " });
});

it("asks for an email address instead of a username", async () => {
  mount();
  await fillAndSubmit("janedoe");
  expect(await screen.findByText("Enter the email you signed up with.")).toBeTruthy();
  expect(fake.auth.signIn.email).not.toHaveBeenCalled();
});

it("restores a session on reload without redirecting to sign-in", async () => {
  fake.state.session = { user: jane };
  fake.state.profile = profile;
  mount("/requests");
  expect(screen.getByRole("status").textContent).toContain("Checking session");
  await screen.findByRole("heading", { name: "Requests" });
  expect(screen.queryByRole("heading", { name: "Welcome back" })).toBeNull();
});

it("sends a new account with no profile and no draft to the profile step", async () => {
  acceptSignIn();
  mount();
  await fillAndSubmit();
  await screen.findByRole("heading", { name: "Finish your profile" });
});

it("explains an unconfirmed email and stays signed out", async () => {
  fake.auth.signIn.email.mockResolvedValueOnce({ data: {}, error: { status: 403, code: "EMAIL_NOT_VERIFIED" } });
  mount();
  await fillAndSubmit();
  expect((await screen.findByRole("alert")).textContent).toContain("Confirm your email first");
  expect((screen.getByRole("button", { name: "Sign in" }) as HTMLButtonElement).disabled).toBe(false);
});

it("returns to the requested app page after login", async () => {
  fake.state.profile = profile;
  acceptSignIn();
  mount("/requests");
  await fillAndSubmit();
  await screen.findByRole("heading", { name: "Requests" });
});

it("rejects external return destinations", async () => {
  fake.state.profile = profile;
  acceptSignIn();
  mount("/signin", { from: { pathname: "//attacker.example" } });
  await fillAndSubmit();
  await screen.findByRole("heading", { name: "Jane Doe" });
});

it("logs out through the backend before clearing the session", async () => {
  fake.state.session = { user: jane };
  fake.state.profile = profile;
  fake.auth.signOut.mockImplementationOnce(async () => { fake.state.session = null; return { error: null }; });
  mount("/dashboard");
  await screen.findByRole("heading", { name: "Jane Doe" });
  await userEvent.click(screen.getByRole("button", { name: "Log out" }));
  await screen.findByRole("heading", { name: "Welcome back" });
  expect(fake.auth.signOut).toHaveBeenCalled();
});

it("does not pretend logout succeeded when it fails", async () => {
  fake.state.session = { user: jane };
  fake.state.profile = profile;
  fake.auth.signOut.mockResolvedValueOnce({ error: { status: 0 } });
  mount("/dashboard");
  await screen.findByRole("heading", { name: "Jane Doe" });
  await userEvent.click(screen.getByRole("button", { name: "Log out" }));
  await screen.findByText(/Sign-out could not be confirmed/);
  expect(screen.getByRole("heading", { name: "Jane Doe" })).toBeTruthy();
});

it("rechecks ended sessions when the window regains focus", async () => {
  fake.state.session = { user: jane };
  fake.state.profile = profile;
  mount("/dashboard");
  await screen.findByRole("heading", { name: "Jane Doe" });
  fake.state.session = null;
  window.dispatchEvent(new Event("focus"));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Welcome back" })).toBeTruthy());
});
