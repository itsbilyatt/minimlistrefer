import type { ReactNode } from "react";

/**
 * Bottom action bar for mobile detail pages so the primary actions stay reachable.
 * Hidden from 1024px up, where the same actions live in the sidebar. Respects the iOS safe area.
 */
export function StickyActionBar({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      role="region"
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-edge bg-canvas px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <div className="mx-auto flex max-w-6xl gap-2 [&>*]:flex-1">{children}</div>
    </div>
  );
}
