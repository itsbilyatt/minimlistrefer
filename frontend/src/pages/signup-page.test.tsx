import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeBackend, type FakeBackend } from "@/lib/fake-backend";

let fake: FakeBackend;
vi.mock("@/lib/backend", () => ({ backend: () => fake.client }));

const { AuthContext } = await import("@/lib/auth-context");
const { SignUpPage } = await import("./signup-page");
type AuthState = import("@/lib/auth-context").AuthState;

const auth: AuthState = {
  user: null, pendingProfile: null, loading: false, signedIn: false, role: "seeker", verified: false, verifiedDomain: "",
  signIn: vi.fn(), completeProfile: vi.fn(), signOut: vi.fn(), refreshSession: vi.fn(),
};

beforeEach(() => {
  fake = fakeBackend();
  localStorage.clear();
  vi.clearAllMocks();
  render(<MemoryRouter><AuthContext.Provider value={auth}><SignUpPage /></AuthContext.Provider></MemoryRouter>);
});

afterEach(() => { cleanup(); localStorage.clear(); });

async function fillForm(email = "jane@example.com") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Full name"), "Jane Doe");
  await user.type(screen.getByLabelText("Username"), "janedoe");
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), "  exact password  ");
  return user;
}

it("creates a seeker account and asks the user to confirm their email", async () => {
  const user = await fillForm();
  await user.click(screen.getByRole("button", { name: "Create account" }));
  const heading = await screen.findByRole("heading", { name: "Check your email" });
  expect(document.activeElement).toBe(heading);
  expect(screen.getByText("jane@example.com")).toBeTruthy();
  expect(screen.queryByLabelText("Password")).toBeNull();
  expect(auth.signIn).not.toHaveBeenCalled();
  expect(fake.auth.signUp.email).toHaveBeenCalledWith(expect.objectContaining({
    email: "jane@example.com", password: "  exact password  ", name: "Jane Doe",
  }));
});

it("uses the employee's work email as the account email", async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("radio", { name: /Employee/ }));
  await user.type(screen.getByLabelText("Full name"), "Jane Doe");
  await user.type(screen.getByLabelText("Username"), "janedoe");
  await user.type(screen.getByLabelText("Work email"), "jane@acme.com");
  await user.type(screen.getByLabelText("Password"), "  exact password  ");
  await user.type(screen.getByLabelText("Company"), "Acme");
  await user.click(screen.getByRole("button", { name: "Create account" }));
  await screen.findByRole("heading", { name: "Check your email" });
  expect(fake.auth.signUp.email).toHaveBeenCalledWith(expect.objectContaining({ email: "jane@acme.com" }));
  expect(JSON.parse(localStorage.getItem("minimalistrefer.signup-draft")!)).toEqual({
    email: "jane@acme.com", username: "janedoe", role: "employee", company: "Acme",
  });
});

it("refuses a personal mailbox for employees before contacting the backend", async () => {
  const user = await fillForm("jane@gmail.com");
  await user.click(screen.getByRole("radio", { name: /Employee/ }));
  await user.type(screen.getByLabelText("Company"), "Acme");
  await user.click(screen.getByRole("button", { name: "Create account" }));
  expect((await screen.findAllByText(/not a personal address like Gmail/)).length).toBeGreaterThan(0);
  expect(fake.auth.signUp.email).not.toHaveBeenCalled();
});

it("rejects an empty form before contacting the backend", async () => {
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(fake.auth.signUp.email).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getByLabelText("Full name"));
});

it("shows backend field errors on their controls and keeps the values", async () => {
  fake.auth.signUp.email.mockResolvedValueOnce({ data: { user: null, session: null }, error: { status: 400, code: "INVALID_EMAIL" } });
  const user = await fillForm();
  await user.click(screen.getByRole("button", { name: "Create account" }));
  expect((await screen.findAllByText("Enter a valid email address.")).length).toBeGreaterThan(0);
  expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("jane@example.com");
  expect(screen.queryByRole("heading", { name: "Check your email" })).toBeNull();
});

it("shows connection errors instead of a successful signup", async () => {
  fake.auth.signUp.email.mockResolvedValueOnce({ data: { user: null, session: null }, error: { status: 0 } });
  const user = await fillForm();
  await user.click(screen.getByRole("button", { name: "Create account" }));
  await screen.findByText(/Could not confirm account creation/);
  expect(screen.queryByRole("heading", { name: "Check your email" })).toBeNull();
});

it("disables inputs and prevents duplicate submissions while waiting", async () => {
  let finish!: () => void;
  fake.auth.signUp.email.mockImplementationOnce(() => new Promise((resolve) => {
    finish = () => resolve({ data: { user: null, session: null }, error: null });
  }));
  const user = await fillForm();
  const form = screen.getByLabelText("Email").closest("form")!;
  await user.click(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByLabelText("Email").matches(":disabled")).toBe(true);
  fireEvent.submit(form);
  expect(fake.auth.signUp.email).toHaveBeenCalledTimes(1);
  finish();
  await screen.findByRole("heading", { name: "Check your email" });
});
