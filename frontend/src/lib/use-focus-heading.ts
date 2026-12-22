import { useEffect, useRef, type RefObject } from "react";

/**
 * Moves focus to a heading when `key` changes after the first render. Use when a form swaps to a success
 * state ("Check your email", "Request sent"): the focused button unmounts and focus would drop to the page.
 * The first render is skipped because the route announcer already focuses the heading on navigation.
 */
export function useFocusHeading<T extends HTMLElement>(key: string): RefObject<T | null> {
  const ref = useRef<T>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [key]);

  return ref;
}
