import type { ComponentProps } from "react";
import { actionClass } from "@/lib/public-ui";
import { Spinner } from "./spinner";

type Variant = Parameters<typeof actionClass>[0];

/**
 * Button with a busy state. While `busy`, it is disabled (blocks double submits), sets aria-busy
 * and shows an inline spinner. `busyLabel` replaces the text so the change is announced.
 */
export function SubmitButton({
  busy = false,
  busyLabel,
  variant = "primary",
  className,
  children,
  disabled,
  type = "submit",
  ...props
}: Omit<ComponentProps<"button">, "className"> & {
  busy?: boolean;
  busyLabel?: string;
  variant?: Variant;
  className?: string;
}) {
  return (
    <button
      type={type}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={actionClass(variant, className)}
      {...props}
    >
      {busy && <Spinner />}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}
