import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeBackend, type FakeBackend } from "./fake-backend";

let fake: FakeBackend;
vi.mock("./backend", () => ({ backend: () => fake.client }));

const { signup, SignupError } = await import("./signup-api");
const { readProfileDraft } = await import("./auth-api");

const payload = {
  name: "Jane Doe", username: "jane", email: "jane@acme.com", password: "  exact password  ",
  role: "employee" as const, company: "Acme",
};

beforeEach(() => { fake = fakeBackend(); localStorage.clear(); });
afterEach(() => localStorage.clear());

it("sends only sign-in fields to auth and keeps the profile choices for the first sign-in", async () => {
  await expect(signup(payload)).resolves.toEqual({ email: "jane@acme.com" });
  expect(fake.auth.signUp.email).toHaveBeenCalledWith({
    email: "jane@acme.com", password: "  exact password  ", name: "Jane Doe",
    callbackURL: `${window.location.origin}/signin`,
  });
  expect(readProfileDraft("jane@acme.com")).toEqual({ username: "jane", role: "employee", company: "Acme" });
  expect(localStorage.getItem("minimalistrefer.signup-draft")).not.toContain("password");
});

it.each([
  [{ status: 400, code: "PASSWORD_TOO_SHORT" }, { password: "Use at least 8 characters." }],
  [{ status: 400, code: "INVALID_EMAIL" }, { email: "Enter a valid email address." }],
])("puts %o on its field", async (error, fields) => {
  fake.auth.signUp.email.mockResolvedValueOnce({ data: { user: null, session: null }, error });
  const failure = await signup(payload).catch((e: unknown) => e);
  expect(failure).toBeInstanceOf(SignupError);
  expect((failure as InstanceType<typeof SignupError>).fields).toEqual(fields);
  expect(readProfileDraft("jane@acme.com")).toBeNull();
});

it("does not claim success when the backend cannot be reached", async () => {
  fake.auth.signUp.email.mockResolvedValueOnce({ data: { user: null, session: null }, error: { status: 0 } });
  await expect(signup(payload)).rejects.toThrow(/Could not confirm account creation/);
});
