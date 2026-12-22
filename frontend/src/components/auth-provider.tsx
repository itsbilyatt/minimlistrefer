import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  createProfile,
  getSession,
  login,
  logout,
  type PendingProfile,
  type ProfileInput,
  type SessionState,
  type SessionUser,
} from "@/lib/auth-api";
import { AuthContext, type AuthState } from "@/lib/auth-context";

/** Identity always comes from the Amplify backend session; the profile row comes from the database. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [pendingProfile, setPendingProfile] = useState<PendingProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const authPending = useRef(false);

  const apply = useCallback((state: SessionState) => {
    setUser(state.status === "ready" ? state.user : null);
    setPendingProfile(state.status === "pending" ? state.pending : null);
    setError("");
  }, []);

  const refreshSession = useCallback(async () => {
    if (authPending.current) return;
    const current = ++generation.current;
    try {
      const restored = await getSession();
      if (current === generation.current) apply(restored);
    } catch {
      if (current === generation.current) setError("Could not check your session. Check your connection and retry.");
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    const onFocus = () => { void refreshSession(); };
    const startup = window.setTimeout(onFocus, 0);
    window.addEventListener("focus", onFocus);
    window.addEventListener("auth:expired", onFocus);
    const timer = window.setInterval(onFocus, 60_000);
    return () => {
      // This is a request counter, not a DOM ref; invalidate any pending response.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      window.clearTimeout(startup);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("auth:expired", onFocus);
      window.clearInterval(timer);
    };
  }, [refreshSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const current = ++generation.current;
    authPending.current = true;
    try {
      const state = await login(email, password);
      if (current === generation.current) {
        apply(state);
        setLoading(false);
      }
    } finally {
      authPending.current = false;
    }
  }, [apply]);

  const completeProfile = useCallback(async (input: ProfileInput) => {
    authPending.current = true;
    try {
      await createProfile(input);
    } finally {
      authPending.current = false;
    }
    await refreshSession();
  }, [refreshSession]);

  const signOut = useCallback(async () => {
    if (authPending.current) return false;
    authPending.current = true;
    const current = ++generation.current;
    try {
      await logout();
      if (current === generation.current) apply({ status: "signed-out" });
      return true;
    } catch {
      setError("Sign-out could not be confirmed. Please try signing out again.");
      return false;
    } finally {
      authPending.current = false;
    }
  }, [apply]);

  const value = useMemo<AuthState>(() => ({
    user, pendingProfile, loading, signedIn: user !== null, role: user?.role ?? "seeker",
    verified: user?.verified ?? false, verifiedDomain: user?.verified_domain ?? "",
    signIn, completeProfile, signOut, refreshSession,
  }), [user, pendingProfile, loading, signIn, completeProfile, signOut, refreshSession]);

  return (
    <AuthContext.Provider value={value}>
      {error && <div role="alert" className="p-3 text-sm text-danger">
        {error} <button type="button" onClick={() => void refreshSession()} className="underline">Check session</button>
      </div>}
      {loading ? <p role="status" className="p-6 text-sm text-dim">Checking session…</p> : children}
    </AuthContext.Provider>
  );
}
