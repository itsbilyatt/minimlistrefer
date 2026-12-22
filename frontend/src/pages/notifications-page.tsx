import { BellOff, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { AppPage } from "@/components/app/app-page";
import { InlineError } from "@/components/ui/inline-error";
import { SkeletonList } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/app-store";
import { actionClass, panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

export function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead } = useAppStore();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { state, reload: retry } = useAppStore();

  const visible = unreadOnly ? notifications.filter((item) => !item.read) : notifications;

  return (
    <AppPage
      title="Notifications"
      description={unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up."}
      actions={
        <>
          <button
            type="button"
            aria-pressed={unreadOnly}
            onClick={() => setUnreadOnly((current) => !current)}
            className={actionClass("outline", unreadOnly ? "border-accent bg-accent/10" : undefined)}
          >
            Unread only
          </button>
          <button type="button" onClick={markAllRead} disabled={unreadCount === 0} className={actionClass("outline")}>
            <CheckCheck className="size-4" aria-hidden="true" />
            Mark all as read
          </button>
        </>
      }
    >
      {state.status === "loading" && <SkeletonList rows={5} label="Loading notifications" />}
      {state.status === "error" && <InlineError message="We couldn't load notifications." onRetry={retry} />}

      {state.status === "ready" &&
        (visible.length > 0 ? (
          <ul className={cn(panelClass, "divide-y divide-edge overflow-hidden")}>
            {visible.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.to}
                  onClick={() => markRead(item.id)}
                  className="flex min-h-16 items-start gap-3 px-4 py-3 transition-colors duration-150 hover:bg-white/5"
                >
                  <span
                    aria-hidden="true"
                    className={cn("mt-2 size-2 shrink-0 rounded-sm", item.read ? "bg-transparent" : "bg-ink")}
                  />
                  <div className="min-w-0">
                    <p className={cn("break-words text-sm leading-relaxed", item.read ? "text-ink/70" : "font-medium text-white")}>
                      {!item.read && <span className="sr-only">Unread: </span>}
                      {item.text}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-dim">{item.time}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={cn(panelClass, "p-10 text-center")}>
            <BellOff className="mx-auto size-6 text-dim" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold tracking-tight text-white">
              {unreadOnly ? "No unread notifications" : "No notifications yet"}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-dim">
              {unreadOnly
                ? "Everything has been read."
                : "You'll see replies to your requests and new referral requests here."}
            </p>
            {unreadOnly ? (
              <button type="button" onClick={() => setUnreadOnly(false)} className={actionClass("outline", "mt-4")}>
                Show all
              </button>
            ) : (
              <Link to="/directory" className={actionClass("primary", "mt-4")}>
                Browse the directory
              </Link>
            )}
          </div>
        ))}
    </AppPage>
  );
}
