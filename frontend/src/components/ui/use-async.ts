import { useCallback, useEffect, useState } from "react";

export type AsyncState<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: T };

/** Simulated network latency. Replace the loader with a real fetch when the backend exists. */
export const MOCK_LATENCY_MS = 350;

/**
 * Loads data through a promise-returning loader so every screen has loading and error states
 * before the real API exists. `?fail=1` in the URL forces the first load to fail, so the Retry path can be tried.
 */
export function useAsync<T>(load: () => T | Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const forceFail = attempt === 0 && new URLSearchParams(window.location.search).get("fail") === "1";
        if (forceFail) throw new Error("Forced failure");
        const data = await load();
        if (!cancelled) setState({ status: "ready", data });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    }, MOCK_LATENCY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // The loader is intentionally excluded: it closes over mock module data and is recreated every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
