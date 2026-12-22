import { useState } from "react";
import { actionClass } from "@/lib/public-ui";
import { Dialog, DialogClose, DialogContent } from "./dialog";
import { SubmitButton } from "./submit-button";

/**
 * Confirmation for destructive actions. With `confirmText`, the confirm button stays disabled until the
 * user types that text. Radix handles the focus trap, Esc and focus restore to the trigger.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  busyLabel,
  cancelLabel = "Cancel",
  busy = false,
  error,
  confirmText,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  busyLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  error?: string;
  /** When set, the user must type this exact text to enable the confirm button. */
  confirmText?: string;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const blocked = confirmText !== undefined && typed !== confirmText;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (!next) setTyped("");
        onOpenChange(next);
      }}
    >
      <DialogContent title={title} description={description}>
        {confirmText !== undefined && (
          <div className="mt-4">
            <label htmlFor="confirm-text" className="mb-1.5 block text-sm font-medium text-ink">
              Type <span className="font-mono text-white">{confirmText}</span> to confirm
            </label>
            <input
              id="confirm-text"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-11 w-full rounded-md border border-line bg-canvas px-3 font-mono text-sm text-ink transition-colors duration-150 hover:border-dim focus:border-accent"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogClose disabled={busy} className={actionClass("outline")}>
            {cancelLabel}
          </DialogClose>
          <SubmitButton type="button" variant="danger" busy={busy} busyLabel={busyLabel} disabled={blocked} onClick={onConfirm}>
            {confirmLabel}
          </SubmitButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}
