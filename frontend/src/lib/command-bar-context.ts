import { createContext, useContext } from "react";

export interface CommandBarState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const CommandBarContext = createContext<CommandBarState | null>(null);

export function useCommandBar() {
  const value = useContext(CommandBarContext);
  if (!value) throw new Error("useCommandBar must be used inside <CommandBarProvider>");
  return value;
}
