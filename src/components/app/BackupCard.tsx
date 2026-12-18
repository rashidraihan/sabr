import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CloudUpload, Download, Share2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  applyBackup,
  buildBackup,
  canShareFiles,
  downloadBackup,
  markBackedUp,
  openBackup,
  PasswordNeeded,
  shareBackup,
  undoRestore,
} from "@/lib/backup";
import { loadLatestFromMega, saveToMega } from "@/lib/cloud/mega";
import { isNativeShell, isShareCancel } from "@/lib/native-files";
import { DB_KEY, profileQuery } from "@/lib/data";

type Busy = "share" | "download" | "import" | "mega-save" | "mega-restore" | null;

export function BackupCard() {
  const qc = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [shareable, setShareable] = useState(false);
  const [native, setNative] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [megaEmail, setMegaEmail] = useState("");
  const [megaPassword, setMegaPassword] = useState("");
  const [megaCode, setMegaCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  useEffect(() => {
    setShareable(canShareFiles());
    setNative(isNativeShell());
  }, []);

  async function run(kind: "share" | "download") {
    setBusy(kind);
    try {
      let message = "Backup saved";
      if (kind === "share") await shareBackup();
      else message = await downloadBackup();
      await qc.invalidateQueries({ queryKey: DB_KEY });
      toast.success(message);
    } catch (e) {
      const cancelled = (e instanceof DOMException && e.name === "AbortError") || isShareCancel(e);
      if (!cancelled) toast.error("Couldn't create the backup");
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
      if (!pw) return;
      backup = await openBackup(text, pw);
    }
    const r = await applyBackup(backup);
    await qc.invalidateQueries({ queryKey: DB_KEY });
    toast.success(`Restored ${r.tasks} items, ${r.completions} check-ins and ${r.logs} sessions`, {
      ...(r.canUndo
        ? {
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

  function closeMega() {
    setMegaOpen(false);
    setMegaPassword("");
    setMegaCode("");
    setNeedsCode(false);
  }

  async function runMega(kind: "mega-save" | "mega-restore") {
    const login = { email: megaEmail, password: megaPassword, code: megaCode };
    if (!login.email.trim() || !login.password) {
      toast.error("Enter your Mega email and password");
      return;
    }
    setBusy(kind);
    try {
      if (kind === "mega-save") {
        const b = await buildBackup();
        await saveToMega(login, b.name, b.text);
        markBackedUp();
        await qc.invalidateQueries({ queryKey: DB_KEY });
        toast.success("Backup saved to your Mega");
      } else {
        const text = await loadLatestFromMega(login);
        if (text === null) toast.error("No Sabr backup found in your Mega yet");
        else await restoreText(text);
      }
      closeMega();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong";
      if (msg === "NEEDS_CODE") {
        setNeedsCode(true);
        toast.error("Mega needs the code from your authenticator app");
      } else {
        toast.error(msg);
      }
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
      <div className="mt-3 flex flex-wrap gap-2">
        {shareable && (
          <Button size="sm" onClick={() => run("share")} disabled={busy !== null}>
            <Share2 className="size-4" /> {busy === "share" ? "Preparing…" : "Drive & more"}
          </Button>
        )}
        <Button
          size="sm"
          variant={shareable ? "outline" : "default"}
          onClick={() => run("download")}
          disabled={busy !== null}
        >
          <Download className="size-4" />{" "}
          {busy === "download" ? "Preparing…" : native ? "Save to phone" : "Download file"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
        >
          <Upload className="size-4" /> {busy === "import" ? "Restoring…" : "Restore"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => (megaOpen ? closeMega() : setMegaOpen(true))}
          disabled={busy !== null}
        >
          <CloudUpload className="size-4" /> Mega
        </Button>
        <input
          ref={input}
          type="file"
          accept={native ? "*/*" : "application/json,.json"}
          className="hidden"
          onChange={(e) => onImport(e.target.files?.[0])}
        />
      </div>

      {megaOpen && (
        <div className="mt-3 space-y-2 rounded-xl border bg-muted/40 p-3">
          <p className="text-[11px] text-muted-foreground">
            Signs in to Mega straight from this device. Your password is never saved.
          </p>
          <Input
            type="email"
            placeholder="Mega email"
            value={megaEmail}
            onChange={(e) => setMegaEmail(e.target.value)}
            autoComplete="off"
          />
          <Input
            type="password"
            placeholder="Mega password"
            value={megaPassword}
            onChange={(e) => setMegaPassword(e.target.value)}
            autoComplete="off"
          />
          {needsCode && (
            <Input
              inputMode="numeric"
              placeholder="Two-factor code"
              value={megaCode}
              onChange={(e) => setMegaCode(e.target.value)}
              autoComplete="one-time-code"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => runMega("mega-save")} disabled={busy !== null}>
              {busy === "mega-save" ? "Uploading…" : "Save to Mega"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => runMega("mega-restore")}
              disabled={busy !== null}
            >
              {busy === "mega-restore" ? "Restoring…" : "Restore latest"}
            </Button>
          </div>
        </div>
      )}

      <p className="mt-2 text-[11px] text-muted-foreground">
        {last
          ? `Last backup ${last.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`
          : "No backup yet."}
      </p>
    </section>
  );
}
