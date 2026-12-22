import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { linkClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/** Page content frame: centered container and a title row. The chrome comes from the layout route. */
export function AppPage({
  title,
  description,
  actions,
  back,
  children,
  /** Extra bottom padding so a sticky mobile action bar does not cover the last content. */
  hasStickyBar = false,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { to: string; label: string };
  children: ReactNode;
  hasStickyBar?: boolean;
}) {
  return (
    <>
      <title>{`${title} | minimalistrefer`}</title>
      <div className={cn("mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10", hasStickyBar && "max-lg:pb-28")}>
        {back && (
          <Link to={back.to} className={cn("-ml-1 mb-2 inline-flex min-h-11 items-center px-1 text-sm", linkClass)}>
            ← {back.label}
          </Link>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h1>
            {description && <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-dim">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </>
  );
}
