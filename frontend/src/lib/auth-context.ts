import { createContext, useContext } from "react";
import type { PendingProfile, ProfileInput, SessionUser } from "./auth-api";

export type AccountRole = "seeker" | "employee";

export interface AuthState {
  user: SessionUser | null;
  /** Signed in, but the profile step (username, role, company) is not done yet. */
  pendingProfile: PendingProfile | null;
  loading: boolean;
  signedIn: boolean;
  role: AccountRole;
  verified: boolean;
  verifiedDomain: string;
  signIn: (email: string, password: string) => Promise<void>;
  completeProfile: (input: ProfileInput) => Promise<void>;
  /** Returns false if server-side logout could not be confirmed. */
  signOut: () => Promise<boolean>;
  refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
