import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";

/** Sends signed-out visitors to /signin and new accounts to the profile step, remembering where they were headed. */
export function RequireAuth() {
  const { signedIn, pendingProfile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p role="status" className="p-6">Checking session…</p>;
  if (pendingProfile) return <Navigate to="/complete-profile" replace />;
  if (!signedIn) {
    return <Navigate to="/signin" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
