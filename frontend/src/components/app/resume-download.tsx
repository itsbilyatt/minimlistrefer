import { Download, FileText } from "lucide-react";
import { useState } from "react";
import { formatSize } from "@/lib/resume-file";
import { downloadResume } from "@/lib/workspace-api";
import { linkClass } from "@/lib/public-ui";
import { cn } from "@/lib/utils";
interface Props {
  requestId: string;
  name: string | null;
  size: number | null;
  /** False while the viewer may not download yet (a referrer before accepting). */
  canDownload: boolean;
  lockedNote: string;
}
/** The resume line of a request: its name and size, and a download button when the viewer may have the file. */
export function ResumeDownload({ requestId, name, size, canDownload, lockedNote }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!name) {
    return (
      <span className="flex items-center gap-1.5">
        <FileText className="size-4 shrink-0 text-dim" aria-hidden="true" />
        No resume attached
      </span>
    );
  }
  async function download() {
    setBusy(true);
    setError("");
    try { await downloadResume(requestId); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not download this resume."); }
    finally { setBusy(false); }
  }
  return (
    <div className="min-w-0">
      <span className="flex items-center gap-1.5">
        <FileText className="size-4 shrink-0 text-dim" aria-hidden="true" />
        <span className="break-all">{name}</span>
        {size ? <span className="shrink-0 font-mono text-xs text-dim">{formatSize(size)}</span> : null}
      </span>
      {canDownload ? (
        <button
          type="button"
          onClick={download}
          disabled={busy}
          className={cn("mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm disabled:opacity-60", linkClass)}
        >
          <Download className="size-3.5 shrink-0" aria-hidden="true" />
          {busy ? "Downloading" : "Download"}
          <span className="sr-only"> {name}</span>
        </button>
      ) : (
        <p className="mt-1 text-xs text-dim">{lockedNote}</p>
      )}
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
