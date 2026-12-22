import type { ReactNode } from "react";
import { Outlet } from "react-router-dom";
import { Footer } from "./footer";
import { Navbar } from "./navbar";

/** Public chrome: Navbar, main landmark and the shared Footer. Also used directly by the 500 boundary. */
export function PublicChrome({ children }: { children: ReactNode }) {
  return (
    <div className="public-theme flex flex-col">
      <Navbar />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <Footer />
    </div>
  );
}

/** Layout route for public pages. The chrome stays mounted while the page inside it changes. */
export function PublicLayout() {
  return (
    <PublicChrome>
      <Outlet />
    </PublicChrome>
  );
}
