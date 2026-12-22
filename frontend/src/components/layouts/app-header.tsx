import { Bell, LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Avatar } from "@/components/public/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAppStore } from "@/lib/app-store";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { SearchTrigger } from "./search-trigger";

function useNavItems() {
  const { role } = useAuth();
  const items: { to: string; label: string }[] = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/directory", label: "Directory" },
    { to: "/requests", label: "My Requests" },
  ];
  // Job seekers can never receive requests, so Incoming is employee-only.
  if (role === "employee") items.push({ to: "/referrals", label: "Incoming" });
  return items;
}

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors duration-150",
    isActive ? "bg-white/5 text-white" : "text-ink/70 hover:bg-white/5 hover:text-white",
  );
}

/** Caps the badge so it never overflows the 44px bell button. */
function badgeText(count: number) {
  return count > 9 ? "9+" : String(count);
}

/**
 * Signed-in top bar, one 48px row at every width. Below 768px the nav moves into a menu dialog
 * so there is no second scrolling row.
 */
export function AppHeader() {
  const items = useNavItems();
  const { signOut, user } = useAuth();
  const { unreadCount } = useAppStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logOut() {
    if (await signOut()) {
      setMenuOpen(false);
      navigate("/");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-edge bg-canvas">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <Link to="/dashboard" className="flex min-h-11 shrink-0 items-center text-base font-semibold tracking-tight text-white">
          minimalistrefer
        </Link>

        <nav aria-label="Main" className="hidden md:flex md:items-center md:gap-1">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-1 justify-center">
          <SearchTrigger />
        </div>

        <div className="flex shrink-0 items-center">
          <Link
            to="/notifications"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            className="relative flex size-11 items-center justify-center rounded-md text-ink/70 transition-colors duration-150 hover:bg-white/5 hover:text-white"
          >
            <Bell className="size-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-sm bg-accent px-1 font-mono text-[10px] font-semibold leading-none text-canvas"
              >
                {badgeText(unreadCount)}
              </span>
            )}
          </Link>

          <Link to="/settings/profile" aria-label="Settings" className="hidden size-11 items-center justify-center md:flex">
            <Avatar name={user?.name ?? "Account"} />
          </Link>
          <button
            type="button"
            onClick={logOut}
            aria-label="Log out"
            className="hidden min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-ink/70 transition-colors duration-150 hover:bg-white/5 hover:text-white md:flex"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>

          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              className="flex size-11 items-center justify-center rounded-md text-ink/70 transition-colors duration-150 hover:bg-white/5 hover:text-white md:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <DialogContent title="Menu" placement="bottom-sheet">
              <nav aria-label="Main mobile" className="mt-3">
                <ul className="space-y-1">
                  {items.map((item) => (
                    <li key={item.to}>
                      <NavLink to={item.to} onClick={() => setMenuOpen(false)} className={(state) => cn(navClass(state), "w-full")}>
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                  <li>
                    <NavLink to="/settings/profile" onClick={() => setMenuOpen(false)} className={(state) => cn(navClass(state), "w-full")}>
                      Settings
                    </NavLink>
                  </li>
                  <li>
                    <button type="button" onClick={logOut} className={cn(navClass({ isActive: false }), "w-full")}>
                      Log out
                    </button>
                  </li>
                </ul>
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
