import { Outlet } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { AppChrome } from "./app-layout";
import { PublicChrome } from "./public-layout";

/** Layout route for pages that exist in both versions (directory, profiles): picks the chrome from the session. */
export function ShellLayout() {
  const { signedIn } = useAuth();
  const content = <Outlet />;
  return signedIn ? <AppChrome>{content}</AppChrome> : <PublicChrome>{content}</PublicChrome>;
}
