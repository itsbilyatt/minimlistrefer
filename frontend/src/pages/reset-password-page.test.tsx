import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

const resetPassword = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend", () => ({ backend: () => ({ auth: { resetPassword } }) }));
const { ResetPasswordPage } = await import("./reset-password-page");

const TOKEN = "B".repeat(24);
function Where() {
  const { pathname, hash, search } = useLocation();
  return <output data-testid="url">{pathname}{search}{hash}</output>;
}
function mount(entry: string) {
  render(<MemoryRouter initialEntries={[entry]}><ResetPasswordPage /><Where /></MemoryRouter>);
}
async function submit(password = "a new password", confirm = password) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("New password"), password);
  await user.type(screen.getByLabelText("Confirm new password"), confirm);
  await user.click(screen.getByRole("button", { name: "Update password" }));
}
afterEach(() => { cleanup(); resetPassword.mockReset(); });

it.each(["/reset-password", "/reset-password?token=short", "/reset-password#token=short"])(
  "treats a missing or malformed token as unusable without calling the backend (%s)", async (entry) => {
    mount(entry);
    expect(await screen.findByRole("heading", { name: "Link can't be used" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Request a new link" })).toBeTruthy();
    expect(resetPassword).not.toHaveBeenCalled();
  });
it.each([`/reset-password?token=${TOKEN}`, `/reset-password#token=${TOKEN}`])(
  "removes the token from the visible URL and submits it with the password (%s)", async (entry) => {
    resetPassword.mockResolvedValue({ data: {}, error: null });
    mount(entry);
    await submit(" spaced password ");
    expect(await screen.findByRole("heading", { name: "Password updated" })).toBeTruthy();
    expect(screen.getByTestId("url").textContent).toBe("/reset-password");
    expect(resetPassword).toHaveBeenCalledWith({ token: TOKEN, newPassword: " spaced password " });
    expect(screen.getByRole("link", { name: "Go to sign in" })).toBeTruthy();
  });
it("keeps client-side validation and does not call the backend on mismatch or short passwords", async () => {
  mount(`/reset-password?token=${TOKEN}`);
  await submit("long enough pw", "different pw");
  expect(await screen.findByText("The passwords do not match.")).toBeTruthy();
  cleanup();
  mount(`/reset-password?token=${TOKEN}`);
  await submit("short", "short");
  expect(await screen.findByText(/Use at least 8 characters/)).toBeTruthy();
  expect(resetPassword).not.toHaveBeenCalled();
});
it("shows the unusable-link state when the backend rejects the token", async () => {
  resetPassword.mockResolvedValue({ data: null, error: { status: 400 } });
  mount(`/reset-password?token=${TOKEN}`);
  await submit();
  expect(await screen.findByRole("heading", { name: "Link can't be used" })).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("invalid, has expired or was already used");
});
it("keeps the form and shows an error for throttling", async () => {
  resetPassword.mockResolvedValue({ data: null, error: { status: 429 } });
  mount(`/reset-password?token=${TOKEN}`);
  await submit();
  expect((await screen.findByRole("alert")).textContent).toContain("Too many attempts");
  expect(screen.getByRole("button", { name: "Update password" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Password updated" })).toBeNull();
});
