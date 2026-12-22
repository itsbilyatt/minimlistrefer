import type { ReactNode, Ref } from "react";
import { panelClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";

/**
 * Centered card used by the sign up, sign in, and password pages. Render inside the AuthLayout route.
 * Pass `headingRef` to move focus to the title after the card swaps to a new state.
 */
export function AuthCard({
  title,
  subtitle,
  headingRef,
  children,
}: {
  title: string;
  subtitle?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
}) {
  return (
    <section className={cn(panelClass, "w-full max-w-md p-6 sm:p-8")}>
      <h1 ref={headingRef} tabIndex={-1} className="break-words text-2xl font-semibold tracking-tight text-white">
        {title}
      </h1>
      {subtitle && <p className="mt-2 text-sm leading-relaxed text-dim">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
