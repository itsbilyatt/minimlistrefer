import { useCallback, useEffect, useState } from "react";
import { loadDirectory, loadPublicReferrer } from "./directory-api";

type Snapshot<T> = { key: string; data?: T; status: "ready" | "error"; error?: string };

function useResource<T>(key: string | null, fetcher: (key: string, signal?: AbortSignal) => Promise<T>) {
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const requestKey = key === null ? null : `${key}\n${attempt}`;
  useEffect(() => {
    if (key === null || requestKey === null) return;
    const controller = new AbortController();
    let current = true;
    async function load() {
      try {
        const data = await fetcher(key!, controller.signal);
        if (current) setSnapshot({ key: requestKey!, data, status: "ready" });
      } catch (error) {
        if (current) setSnapshot({ key: requestKey!, status: "error", error: error instanceof Error ? error.message : "Could not load results." });
      }
    }
    void load();
    return () => { current = false; controller.abort(); };
  }, [key, requestKey, fetcher]);
  if (key === null) return { status: "ready" as const, data: undefined, error: undefined, retry };
  if (snapshot?.key !== requestKey) return { status: "loading" as const, data: undefined, error: undefined, retry };
  return { ...snapshot, retry };
}

export function useDirectory(query: string, enabled = true) {
  return useResource(enabled ? query : null, loadDirectory);
}
export function usePublicReferrer(username: string | undefined, enabled = true) {
  return useResource(enabled && username ? username : null, loadPublicReferrer);
}
