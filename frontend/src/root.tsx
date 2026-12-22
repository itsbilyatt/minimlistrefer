import { MotionConfig } from "framer-motion";
import { Outlet } from "react-router-dom";
import { AppStoreProvider } from "@/components/app-store-provider";
import { AuthProvider } from "@/components/auth-provider";
import { CommandBarProvider } from "@/components/command-bar-provider";
import { ErrorBoundary } from "@/components/error-boundary";
import { RouteEffects, SkipLink } from "@/components/layouts/route-effects";

/**
 * Root route: providers, the skip link, route announcements and the error boundary. Everything here stays
 * mounted across navigation. MotionConfig keeps reduced-motion handling in one place.
 */
export function Root() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppStoreProvider>
          <CommandBarProvider>
            <SkipLink />
            <RouteEffects />
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </CommandBarProvider>
        </AppStoreProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
