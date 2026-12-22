import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { RequestStatus } from "@/data/app-data";
import type { PublicReferrer } from "@/data/public-referrers";
import { AppStoreContext, type AppStore } from "@/lib/app-store";
import { useAuth } from "@/lib/auth-context";
import { changeReferralStatus, loadWorkspace, readAllNotifications, readNotification, type Workspace } from "@/lib/workspace-api";

import { loadDirectory } from "@/lib/directory-api";

/** A new account gets a new subtree: no previous account data or form drafts survive. */
export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <ScopedStore key={user?.id ?? "anonymous"} authenticated={Boolean(user)}>{children}</ScopedStore>;
}

function ScopedStore({ authenticated, children }: { authenticated: boolean; children: ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  const [directory, setDirectory] = useState<PublicReferrer[]>([]);
  const [directoryTotal, setDirectoryTotal] = useState(0);
  const [directoryCompanyCount, setDirectoryCompanyCount] = useState(0);
  const [directoryStatus, setDirectoryStatus] = useState<AppStore["directoryStatus"]>("loading");
  const generation = useRef(0);
  const directoryGeneration = useRef(0);

  const reload = useCallback(async () => {
    if (!authenticated) return;
    const current = ++generation.current;
    try {
      const data = await loadWorkspace();
      if (current === generation.current) { setWorkspace(data); setError(""); }
    } catch (failure) {
      if (current === generation.current) setError(failure instanceof Error ? failure.message : "Could not load your workspace.");
      throw failure;
    }
  }, [authenticated]);
  const reloadDirectory = useCallback(async () => {
    const current = ++directoryGeneration.current;
    try {
      const rows = await loadDirectory();
      if (current === directoryGeneration.current) { setDirectory(rows.items); setDirectoryTotal(rows.total); setDirectoryCompanyCount(rows.company_count); setDirectoryStatus("ready"); }
    } catch {
      if (current === directoryGeneration.current) { setDirectory([]); setDirectoryTotal(0); setDirectoryCompanyCount(0); setDirectoryStatus("error"); }
    }
  }, []);

  useEffect(() => {
    const startup = window.setTimeout(() => { void reload().catch(() => {}); void reloadDirectory(); }, 0);
    return () => {
      window.clearTimeout(startup);
      // Request counters intentionally invalidate responses after an account switch.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      // eslint-disable-next-line react-hooks/exhaustive-deps
      directoryGeneration.current++;
    };
  }, [reload, reloadDirectory]);

  async function markRead(id: string) {
    try { await readNotification(id); await reload(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not mark notification read."); }
  }
  async function markAllRead() {
    try { await readAllNotifications(); await reload(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not mark notifications read."); }
  }
  async function setReferralStatus(id: string, status: RequestStatus) {
    await changeReferralStatus(id, status);
    await reload();
  }
  const requests = workspace?.requests ?? [];
  const notifications = workspace?.notifications ?? [];
  const value: AppStore = {
    profile: workspace?.profile ?? null, ownProfile: workspace?.ownProfile ?? null,
    privacy: workspace?.privacy ?? null,
    preferences: workspace?.preferences ?? null, requests, notifications,
    unreadCount: notifications.filter((item) => !item.read).length,
    referrals: workspace?.referrals ?? [], timelines: workspace?.timelines ?? {},
    markRead, markAllRead, setReferralStatus, reload,
    state: { status: workspace || !authenticated ? "ready" : error ? "error" : "loading", data: requests },
    directory, directoryStatus, directoryTotal, directoryCompanyCount, reloadDirectory,
  };
  return <AppStoreContext.Provider value={value}>
    {error && <p role="alert" className="p-4 text-sm text-danger">{error} <button className="underline" onClick={() => void reload().catch(() => {})}>Retry</button></p>}
    {authenticated && !workspace
      ? <p role="status" className="p-6 text-sm text-dim">{error ? "Your data is unavailable. Retry to continue." : "Loading your workspace..."}</p>
      : children}
  </AppStoreContext.Provider>;
}
