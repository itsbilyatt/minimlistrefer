import type { ReactNode } from "react";
import { Outlet } from "react-router-dom";
import { Footer } from "./footer";
import { AppHeader } from "./app-header";
import { VerificationBanner } from "./verification-banner";

/** Signed-in chrome: header, verification banner, main landmark and the shared Footer. */
export function AppChrome({ children }: { children: ReactNode }) {
  return (
    <div className="public-theme flex flex-col">
      <AppHeader />
      <VerificationBanner />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <Footer />
    </div>
  );
}

/** Layout route for signed-in pages. Nest under RequireAuth. */
export function AppLayout() {
  return (
    <AppChrome>
      <Outlet />
    </AppChrome>
  );
}
