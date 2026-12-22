import { createContext, useContext } from "react";
import type { AppNotification, IncomingReferral, RequestStatus, SentRequest, TimelineEvent } from "@/data/app-data";
import type { PublicReferrer } from "@/data/public-referrers";
import type { NotificationPreferences, PrivacySettings, UserProfile } from "./workspace-api";

export interface AppStore {
  profile: UserProfile | null;
  ownProfile: PublicReferrer | null;
  privacy: PrivacySettings | null;
  preferences: NotificationPreferences | null;
  requests: SentRequest[];
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  referrals: IncomingReferral[];
  timelines: Record<string, TimelineEvent[]>;
  setReferralStatus: (id: string, status: RequestStatus) => Promise<void>;
  reload: () => Promise<void>;
  state: { status: "loading" | "error" | "ready"; data: SentRequest[] };
  directory: PublicReferrer[];
  directoryStatus: "loading" | "error" | "ready";
  directoryTotal: number;
  directoryCompanyCount: number;
  reloadDirectory: () => Promise<void>;
}
export const AppStoreContext = createContext<AppStore | null>(null);
export function useAppStore() {
  const value = useContext(AppStoreContext);
  if (!value) throw new Error("useAppStore must be used inside <AppStoreProvider>");
  return value;
}
