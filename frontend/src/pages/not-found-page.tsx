import { Link } from "react-router-dom";
import { actionClass } from "@/lib/public-ui";

export function NotFoundPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <title>Page not found | minimalistrefer</title>
      <section className="w-full max-w-md text-center">
        <p className="font-mono text-6xl font-semibold tracking-tight text-dim">404</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-dim">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/" className={actionClass("primary")}>
            Go home
          </Link>
          <Link to="/directory" className={actionClass("outline")}>
            Browse the Directory
          </Link>
        </div>
      </section>
    </div>
  );
}
