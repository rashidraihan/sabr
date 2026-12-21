import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CloudUpload, Download, Share2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  applyBackup,
  canShareFiles,
  downloadBackup,
  openBackup,
  PasswordNeeded,
  shareBackup,
  undoRestore,
} from "@/lib/backup";
import { isNativeShell, isShareCancel, pickBackupText } from "@/lib/native-files";
import { DB_KEY, profileQuery } from "@/lib/data";

type Busy = "share" | "download" | "import" | null;

export function BackupCard() {
  const qc = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [shareable, setShareable] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => {
    setShareable(canShareFiles());
    setNative(isNativeShell());
  }, []);

  async function run(kind: "share" | "download") {
    setBusy(kind);
    try {
      const result = kind === "share" ? await shareBackup() : await downloadBackup();
      await qc.invalidateQueries({ queryKey: DB_KEY });
      if (result.confirmed) toast.success(result.message);
      else toast(result.message);
    } catch (e) {
      const cancelled = (e instanceof DOMException && e.name === "AbortError") || isShareCancel(e);
      if (cancelled) toast("Cancelled");
      else toast.error("Couldn't create the backup. Try again.");
    } finally {
      setBusy(null);
    }
  }

  /** Merges backup text into this device, asking for the password when locked. */
  async function restoreText(text: string) {
    let backup;
    try {
      backup = await openBackup(text);
    } catch (e) {
      if (!(e instanceof PasswordNeeded)) throw e;
      const pw = window.prompt("This backup is locked. Enter its password:") ?? "";
      if (!pw) {
        toast("Cancelled");
        return;
      }
      backup = await openBackup(text, pw);
    }
    const r = await applyBackup(backup);
    await qc.invalidateQueries({ queryKey: DB_KEY });
    if (r.tasks + r.completions + r.logs === 0) {
      toast("Nothing new to restore. Everything in this backup is already here.");
      return;
    }
    toast.success(`Restored ${r.tasks} items`, {
      description: `${r.completions} check-ins and ${r.logs} sessions${
        r.canUndo ? ". You can undo this for 10 seconds" : ""
      }`,
      ...(r.canUndo
        ? {
            duration: 10000,
            action: {
              label: "Undo",
              onClick: () => {
                if (undoRestore()) void qc.invalidateQueries({ queryKey: DB_KEY });
              },
            },
          }
        : {}),
    });
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    setBusy("import");
    try {
      await restoreText(await file.text());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't restore that file");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  /** In the Android app this opens the document picker with Drive and the rest; elsewhere a file input. */
  async function pickAndRestore() {
    setBusy("import");
    try {
      const text = await pickBackupText();
      if (text === undefined) {
        setBusy(null);
        input.current?.click();
        return;
      }
      if (text === null) {
        toast("Cancelled");
        return;
      }
      await restoreText(text);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't restore that file");
    } finally {
      setBusy(null);
    }
  }

  const last = profile.last_backup_at ? new Date(profile.last_backup_at) : null;

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <CloudUpload className="size-4" /> Backup
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground">
          Optional
        </span>
      </h2>
      <div className={`mt-3 grid gap-2 ${shareable ? "grid-cols-2" : "grid-cols-1"}`}>
        <Button size="sm" onClick={() => run("download")} disabled={busy !== null}>
          <Download className="size-4" />{" "}
          {busy === "download" ? "Saving…" : native ? "Save to phone" : "Download file"}
        </Button>
        {shareable && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => run("share")}
            disabled={busy !== null}
          >
            <Share2 className="size-4" /> {busy === "share" ? "Opening…" : "Cloud"}
          </Button>
        )}
      </div>
      <Button
        size="sm"
        variant="outline"
        className="mt-2 w-full"
        onClick={pickAndRestore}
        disabled={busy !== null}
      >
        <Upload className="size-4" />{" "}
        {busy === "import" ? "Restoring…" : "Restore"}
      </Button>
      <input
        ref={input}
        type="file"
        accept={native ? "*/*" : "application/json,.json"}
        className="hidden"
        onChange={(e) => onImport(e.target.files?.[0])}
      />

      <p className="mt-2 text-[11px] text-muted-foreground">
        {last
          ? `Last backup ${last.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`
          : "No backup yet."}
      </p>
    </section>
  );
}
