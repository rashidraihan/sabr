import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  canSelfUpdate,
  checkForUpdate,
  CURRENT_VERSION,
  startUpdate,
  type UpdateInfo,
} from "@/lib/updates";

/** Profile card for the Android app: check for a newer Sabr and download it. */
export function UpdateCard() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => setShow(canSelfUpdate()), []);
  if (!show) return null;

  async function check() {
    setBusy(true);
    setStatus("");
    try {
      const found = await checkForUpdate();
      setInfo(found);
      setStatus(found ? `Version ${found.version} is ready.` : "You have the latest version.");
    } catch {
      setStatus("Couldn't check for updates. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (!info) return;
    try {
      const opened = await startUpdate(info);
      if (opened) toast("Download opened. When it finishes, tap it and choose Update.");
      else toast.error("Couldn't open the download. Try again.");
    } catch {
      toast.error("Couldn't open the download. Try again.");
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <RefreshCw className="size-4" /> Updates
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground">
          Version {CURRENT_VERSION}
        </span>
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {info ? (
          <Button size="sm" onClick={download}>
            Download {info.version}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={check} disabled={busy}>
            {busy ? "Checking…" : "Check for updates"}
          </Button>
        )}
        {status && <p className="text-xs text-muted-foreground">{status}</p>}
      </div>
    </section>
  );
}
