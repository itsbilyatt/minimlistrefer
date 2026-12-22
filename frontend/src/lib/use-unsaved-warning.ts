import { useEffect } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Warns before leaving a page with unsaved changes: the browser prompt on reload or tab close, and a
 * confirm dialog for in-app navigation. Needs a data router (createBrowserRouter).
 */
export function useUnsavedWarning(dirty: boolean) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return blocker;
}
