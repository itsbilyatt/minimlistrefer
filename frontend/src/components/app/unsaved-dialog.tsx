import type { Blocker } from "react-router-dom";
import { actionClass } from "@/lib/public-ui";
import { Dialog, DialogContent } from "@/components/ui/dialog";

/** Confirm dialog shown when the user navigates away from a settings form with unsaved changes. */
export function UnsavedDialog({ blocker }: { blocker: Blocker }) {
  const open = blocker.state === "blocked";
  return (
    <Dialog open={open} onOpenChange={(next) => !next && blocker.state === "blocked" && blocker.reset()}>
      <DialogContent title="Leave without saving?" description="You have unsaved changes. If you leave now, they will be lost.">
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => blocker.state === "blocked" && blocker.reset()} className={actionClass("outline")}>
            Stay on page
          </button>
          <button type="button" onClick={() => blocker.state === "blocked" && blocker.proceed()} className={actionClass("danger")}>
            Leave
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
