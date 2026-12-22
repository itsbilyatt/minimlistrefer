import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { AppPage } from "./app-page";

const SETTINGS_NAV: { to: string; label: string }[] = [
  { to: "/settings/profile", label: "Profile" },
  { to: "/settings/account", label: "Account" },
  { to: "/settings/privacy", label: "Privacy" },
  { to: "/settings/notifications", label: "Notifications" },
];

/** Settings pages share this frame: a section nav on the left (a scrolling row on mobile) and the form on the right. */
export function SettingsLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <AppPage title={title} description={description}>
      <div className="grid gap-8 md:grid-cols-[200px_1fr]">
        <nav aria-label="Settings" className="-mx-4 overflow-x-auto px-4 py-1 md:mx-0 md:px-0">
          <ul className="flex w-max gap-1 md:w-auto md:flex-col">
            {SETTINGS_NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150",
                      isActive ? "bg-white/5 text-white" : "text-ink/70 hover:bg-white/5 hover:text-white",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 max-w-2xl">{children}</div>
      </div>
    </AppPage>
  );
}

/** Save button row shared by the settings forms: status text beside the button. */
export function SaveStatus({ saving, justSaved, dirty }: { saving: boolean; justSaved: boolean; dirty: boolean }) {
  return (
    <p role="status" aria-live="polite" className="font-mono text-xs text-dim">
      {saving ? "Saving" : justSaved ? "Saved" : dirty ? "Unsaved changes" : ""}
    </p>
  );
}
