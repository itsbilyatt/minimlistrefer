import { cn } from "@/lib/utils";

type ActionVariant = "primary" | "ghost" | "outline" | "danger";

const base =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-4 text-sm font-semibold transition-colors duration-150 " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 " +
  "aria-busy:cursor-progress";

const variants: Record<ActionVariant, string> = {
  // Canvas-colored text on emerald #10B981 is about 8:1, well above AA.
  primary: "bg-accent text-canvas hover:bg-emerald-400 disabled:hover:bg-accent",
  ghost: "text-ink hover:bg-white/5 disabled:hover:bg-transparent",
  outline:
    "border border-line text-ink hover:border-dim hover:bg-white/5 disabled:hover:border-line disabled:hover:bg-transparent",
  danger: "border border-danger/50 text-danger hover:bg-danger/10 disabled:hover:bg-transparent",
};

/** Dark card surface used across the app pages. */
export const panelClass = "rounded-md border border-edge bg-card";

/** Class names for a link or button. Use on `<Link>` or `<button>`. */
export function actionClass(variant: ActionVariant = "primary", className?: string) {
  return cn(base, variants[variant], className);
}

/** Shared look for text inputs. Control borders use `line`, which keeps 3:1 contrast against the canvas. */
export const inputClass =
  "h-11 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink placeholder:text-dim transition-colors duration-150 hover:border-dim focus:border-accent aria-[invalid=true]:border-danger";

/** Inline text link: neutral text with an underline. Emerald is kept for the focus ring. */
export const linkClass =
  "font-medium text-ink underline decoration-dim underline-offset-4 transition-colors duration-150 hover:text-white hover:decoration-white";

/** Footer and nav style links: muted until hovered. */
export const mutedLinkClass = "text-dim transition-colors duration-150 hover:text-white";

/** Body copy. One step down from primary text. */
export const bodyTextClass = "text-ink/80";

/** Field and form-level error text. */
export const errorTextClass = "text-danger";

/** Section header: small, uppercase, tracked. */
export const sectionLabelClass = "text-xs font-semibold uppercase tracking-wider text-dim";

/** Small mono tag. Tags may be slightly rounded; buttons never are pills. */
export const tagClass =
  "inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 font-mono text-xs text-ink/80";
