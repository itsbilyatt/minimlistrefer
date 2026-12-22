import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

type Placement = "center" | "bottom-sheet";

/**
 * Radix dialog with the shared overlay and surface. Radix provides the focus trap, Esc to close
 * and focus restore. The entrance is a 100ms fade (opacity only).
 */
export function DialogContent({
  title,
  description,
  placement = "center",
  hideTitle = false,
  className,
  children,
}: {
  title: string;
  description?: string;
  placement?: Placement;
  /** Keeps the title for screen readers only. */
  hideTitle?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="dialog-fade fixed inset-0 z-50 bg-black/70" />
      <RadixDialog.Content
        // Without a description, pass an explicit undefined so Radix does not warn about a missing one.
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn(
          "dialog-fade fixed z-50 border border-edge bg-card text-ink",
          placement === "center" &&
            "left-1/2 top-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-md p-6",
          placement === "bottom-sheet" &&
            "inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-md border-b-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <RadixDialog.Title className={cn("text-base font-semibold tracking-tight text-white", hideTitle && "sr-only")}>
            {title}
          </RadixDialog.Title>
          {!hideTitle && (
            <RadixDialog.Close
              aria-label="Close"
              className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-md text-dim transition-colors duration-150 hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </RadixDialog.Close>
          )}
        </div>
        {description && (
          <RadixDialog.Description className="mt-2 text-sm leading-relaxed text-dim">{description}</RadixDialog.Description>
        )}
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
