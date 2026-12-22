import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeBackend, type FakeBackend } from "./fake-backend";

let fake: FakeBackend;
vi.mock("./backend", () => ({ backend: () => fake.client }));

const { AuthError, ProfileError, createProfile, getSession, login, saveProfileDraft } = await import("./auth-api");

const jane = { id: "user-1", email: "jane@acme.com", name: "Jane Doe" };

beforeEach(() => { fake = fakeBackend(); localStorage.clear(); });
afterEach(() => localStorage.clear());

it("reports signed out when there is no session", async () => {
  await expect(getSession()).resolves.toEqual({ status: "signed-out" });
});

it("treats an unreachable backend as a connection error, not as signed out", async () => {
  fake.auth.getSession.mockResolvedValueOnce({ data: { session: null }, error: { status: 0 } });
  await expect(getSession()).rejects.toThrow(/Could not reach the server/);
});

it("builds the session user from the profile row and shows a domain only when verified", async () => {
  fake.state.session = { user: jane };
  fake.state.profile = { id: "user-1", username: "jane", full_name: "Jane Doe", role: "employee", company: "Acme", email_domain: "acme.com", verified: true };
  await expect(getSession()).resolves.toEqual({ status: "ready", user: {
    id: "user-1", name: "Jane Doe", username: "jane", email: "jane@acme.com", role: "employee", verified: true, verified_domain: "acme.com",
  } });
  fake.state.profile = { ...fake.state.profile, verified: false };
  const state = await getSession();
  expect(state.status === "ready" && state.user.verified_domain).toBe("");
});

it("writes the profile from the sign-up draft with only the user-chosen columns", async () => {
  fake.state.session = { user: jane };
  saveProfileDraft("Jane@Acme.com", { username: "jane", role: "employee", company: "Acme" });
  const state = await getSession();
  expect(state.status).toBe("ready");
  expect(fake.state.insert).toHaveBeenCalledWith({ username: "jane", role: "employee", company: "Acme" });
  expect(localStorage.length).toBe(0);
});

it("ignores a draft saved for another email and asks for the profile instead", async () => {
  fake.state.session = { user: jane };
  saveProfileDraft("someone@else.com", { username: "other", role: "seeker" });
  await expect(getSession()).resolves.toEqual({ status: "pending", pending: { email: "jane@acme.com", name: "Jane Doe" } });
  expect(fake.state.insert).not.toHaveBeenCalled();
});

it("drops company for seekers even if one is passed", async () => {
  fake.state.session = { user: jane };
  await createProfile({ username: "jane", role: "seeker", company: "Acme" });
  expect(fake.state.insert).toHaveBeenCalledWith({ username: "jane", role: "seeker", company: null });
});

it.each([
  [{ code: "WRITE_CONFLICT", message: "conflict" }, "username", /username is taken/],
  [{ code: "P0001", message: "work_email_required" }, "role", /company email address/],
  [{ code: "XX000", message: "private server details" }, undefined, /Could not save your profile/],
])("maps profile write error %o without leaking internals", async (error, field, message) => {
  fake.state.insert.mockResolvedValueOnce({ data: null, error });
  const failure = await createProfile({ username: "jane", role: "seeker" }).catch((e: unknown) => e);
  expect(failure).toBeInstanceOf(ProfileError);
  expect((failure as InstanceType<typeof ProfileError>).field).toBe(field);
  expect((failure as Error).message).toMatch(message);
  expect((failure as Error).message).not.toContain("private server details");
});

it.each([
  [{ status: 403, code: "EMAIL_NOT_VERIFIED" }, /Confirm your email first/],
  [{ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" }, /Incorrect email or password/],
  [{ status: 429 }, /Too many attempts/],
  [{ status: 0 }, /Could not reach the server/],
  [{ status: 500, message: "private server details" }, /Could not sign in/],
])("maps sign-in error %o to a plain sentence", async (error, message) => {
  fake.auth.signIn.email.mockResolvedValueOnce({ data: {}, error });
  const failure = await login("jane@acme.com", "pw").catch((e: unknown) => e);
  expect(failure).toBeInstanceOf(AuthError);
  expect((failure as Error).message).toMatch(message);
});
