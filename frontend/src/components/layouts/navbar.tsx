import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { actionClass, mutedLinkClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";
import { SearchTrigger } from "./search-trigger";

/** Public top bar: 48px. Wordmark, centered search trigger, and account actions. Compact below 640px so it fits 320px. */
export function Navbar() {
  const { signedIn, signOut } = useAuth();
  const navigate = useNavigate();

  async function logOut() {
    if (await signOut()) navigate("/");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-edge bg-canvas">
      <nav aria-label="Main" className="mx-auto flex h-12 max-w-6xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <Link to="/" className="flex min-h-11 shrink-0 items-center text-base font-semibold tracking-tight text-white">
          minimalistrefer
        </Link>

        <div className="flex flex-1 justify-center">
          <SearchTrigger />
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link to="/#how-its-free" className={cn("hidden min-h-11 items-center px-2 text-sm lg:inline-flex", mutedLinkClass)}>
            How it&apos;s free
          </Link>
          {signedIn ? (
            <>
              <Link to="/dashboard" className={actionClass("ghost", "px-3")}>
                Dashboard
              </Link>
              <button type="button" onClick={logOut} className={actionClass("outline", "px-3 max-sm:hidden")}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/signin" className={actionClass("ghost", "px-3")}>
                Sign in
              </Link>
              <Link to="/signup" className={actionClass("primary", "px-3")}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
