import { Search } from "lucide-react";
import { useCommandBar } from "@/lib/command-bar-context";

const IS_MAC = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform);

/** Top-bar button that opens the command bar. A wide field on desktop, an icon on small screens. */
export function SearchTrigger() {
  const { setOpen } = useCommandBar();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        className="hidden h-9 w-full max-w-sm items-center gap-2 rounded-md border border-line bg-card px-3 text-left text-sm text-dim transition-colors duration-150 hover:border-dim lg:flex"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate">Search company, role, skill</span>
        <kbd className="rounded-sm border border-line px-1.5 font-mono text-xs text-dim">{IS_MAC ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search company, role, skill"
        aria-haspopup="dialog"
        className="flex size-11 items-center justify-center rounded-md text-ink/70 transition-colors duration-150 hover:bg-white/5 hover:text-white lg:hidden"
      >
        <Search className="size-5" aria-hidden="true" />
      </button>
    </>
  );
}
