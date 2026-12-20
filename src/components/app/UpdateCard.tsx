import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readUpdate, saveUpdate } from "@/lib/update-state";
import {
  canSelfUpdate,
  checkForUpdate,
  CURRENT_VERSION,
  startUpdate,
  updateMessage,
  type UpdateInfo,
} from "@/lib/updates";

/** Profile card for the Android app: check for a newer Sabr and download it. */
export function UpdateCard() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<UpdateInfo | null>(() => readUpdate());
  const [status, setStatus] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [percent, setPercent] = useState(0);
  useEffect(() => setShow(canSelfUpdate()), []);
  if (!show) return null;

  async function check() {
    setBusy(true);
    setStatus("");
    try {
      const found = await checkForUpdate();
      saveUpdate(found);
      setInfo(found);
      setStatus(found ? `Version ${found.version} is ready.` : "You have the latest version.");
    } catch {
      setStatus("Couldn't check for updates. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  async function download() {
    if (!info || downloading) return;
    setDownloading(true);
    setPercent(0);
    setStatus("");
    const outcome = await startUpdate(info, setPercent);
    setDownloading(false);
    const { text, error } = updateMessage(outcome);
    if (error) toast.error(text);
    else setStatus(text);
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
          <Button size="sm" onClick={download} disabled={downloading}>
            {downloading ? `Downloading… ${percent}%` : `Download ${info.version}`}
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
