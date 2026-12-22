import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthState } from "@/lib/auth-context";
import { VerificationCard } from "./verification-card";

const auth = (verified: boolean): AuthState => ({
  user: null, pendingProfile: null, loading: false, signedIn: true, role: "employee",
  verified, verifiedDomain: verified ? "acme.com" : "",
  signIn: vi.fn(), completeProfile: vi.fn(), signOut: vi.fn(), refreshSession: vi.fn(),
});

function mount(verified: boolean) {
  render(<MemoryRouter><AuthContext.Provider value={auth(verified)}><VerificationCard /></AuthContext.Provider></MemoryRouter>);
}

afterEach(cleanup);

it("shows the confirmed domain and offers nothing to send", () => {
  mount(true);
  expect(screen.getByRole("img", { name: "Verified employee, @acme.com" })).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

it("shows unverified without claiming a domain", () => {
  mount(false);
  expect(screen.getByText("Unverified")).toBeTruthy();
  expect(screen.queryByText(/@acme\.com/)).toBeNull();
});
