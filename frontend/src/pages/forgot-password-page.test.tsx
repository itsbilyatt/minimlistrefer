import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

const requestReset = vi.hoisted(() => vi.fn());
vi.mock("@/lib/backend", () => ({ backend: () => ({ auth: { requestPasswordReset: requestReset } }) }));
const { ForgotPasswordPage } = await import("./forgot-password-page");

function mount() {
  render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
}
async function submit(email: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Send reset link" }));
}
afterEach(() => { cleanup(); requestReset.mockReset(); });

it("sends only the email and the reset page address, then shows a neutral confirmation", async () => {
  requestReset.mockResolvedValue({ data: {}, error: null });
  mount();
  await submit("jane@example.com");
  const status = await screen.findByRole("status");
  expect(status.textContent).toContain("If an account exists for");
  expect(requestReset).toHaveBeenCalledWith({ email: "jane@example.com", redirectTo: `${window.location.origin}/reset-password` });
});
it("validates the email before calling the server", async () => {
  mount();
  await submit("not-an-email");
  expect(await screen.findByText("Enter a valid email address.")).toBeTruthy();
  expect(requestReset).not.toHaveBeenCalled();
});
it("shows a message when throttled and does not claim an email was sent", async () => {
  requestReset.mockResolvedValue({ data: null, error: { status: 429 } });
  mount();
  await submit("jane@example.com");
  expect(await screen.findByText("Too many attempts. Try again later.")).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
});
it("shows a connection error without a success state", async () => {
  requestReset.mockRejectedValue(new TypeError("offline"));
  mount();
  await submit("jane@example.com");
  expect(await screen.findByText(/Could not reach the server/)).toBeTruthy();
  expect(screen.queryByRole("status")).toBeNull();
});
