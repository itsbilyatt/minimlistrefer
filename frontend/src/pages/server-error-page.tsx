import { Link } from "react-router-dom";
import { actionClass } from "@/lib/public-ui";

/**
 * Content of the 500 page. `onRetry` is passed by the error boundary, which re-mounts the failing page.
 * On the plain /500 route, Try again reloads the page. The chrome comes from the layout around it.
 */
export function ServerErrorPage({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <title>Something went wrong | minimalistrefer</title>
      <section className="w-full max-w-md text-center">
        <p className="font-mono text-6xl font-semibold tracking-tight text-danger">500</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-dim">It&apos;s on our side, not yours. Try again in a moment.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={onRetry ?? (() => window.location.reload())} className={actionClass("primary")}>
            Try again
          </button>
          <Link to="/" className={actionClass("outline")}>
            Go home
          </Link>
        </div>
      </section>
    </div>
  );
}
