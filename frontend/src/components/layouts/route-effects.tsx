import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * Route-change behavior in one place:
 * - scroll to the top, or to the element matching the URL hash
 * - move focus to the page's main heading (tabIndex -1) so keyboard and screen reader users land on new content
 * - announce the new page title in a polite live region
 * The first render is skipped so the initial page load does not steal focus.
 * Only the pathname triggers it, so changing filters in the query string does not.
 */
export function RouteEffects() {
  const { pathname, hash } = useLocation();
  const [announcement, setAnnouncement] = useState("");
  const first = useRef(true);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);

    if (first.current) {
      first.current = false;
      return;
    }

    // Wait a frame so the new page (and its <title>) has committed.
    const frame = requestAnimationFrame(() => {
      const main = document.getElementById("main");
      const heading = main?.querySelector<HTMLElement>("h1");
      const target = heading ?? main;
      if (target) {
        target.setAttribute("tabindex", "-1");
        target.setAttribute("data-route-focus", "");
        target.focus({ preventScroll: true });
      }
      setAnnouncement(document.title);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return (
    <div aria-live="polite" aria-atomic="true" role="status" className="sr-only">
      {announcement}
    </div>
  );
}

/** First focusable element on the page. Visible only on focus. */
export function SkipLink() {
  return (
    <a
      href="#main"
      onClick={(event) => {
        // Keep the router URL clean and move focus explicitly.
        event.preventDefault();
        const main = document.getElementById("main");
        main?.setAttribute("tabindex", "-1");
        main?.focus();
        main?.scrollIntoView();
      }}
      className="fixed left-2 top-2 z-[60] -translate-y-16 rounded-md border border-edge bg-card px-4 py-3 text-sm font-medium text-white transition-transform duration-150 focus:translate-y-0"
    >
      Skip to content
    </a>
  );
}
