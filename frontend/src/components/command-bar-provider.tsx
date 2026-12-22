import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CommandBarContext } from "@/lib/command-bar-context";
import { CommandBar } from "./command-bar";

/** Owns the open state and the global Cmd+K / Ctrl+K shortcut. Must sit inside the router and auth providers. */
export function CommandBarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const value = useMemo(() => ({ open, setOpen }), [open]);

  return (
    <CommandBarContext.Provider value={value}>
      {children}
      <CommandBar />
    </CommandBarContext.Provider>
  );
}
