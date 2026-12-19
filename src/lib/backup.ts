// Backup = one JSON file with all data and voice memo audio.
// It can be locked with a password, saved anywhere, and restored (merged) later.
import { base64ToBlob, blobToBase64, getAudio, putAudio } from "./audio-store";
import { isLocked, lockText, unlockText } from "./crypto";
import { isNativeShell, saveTextToPhone, shareTextFile } from "./native-files";
import { mergeDB, normalizeDB, readDB, updateDB, writeDB } from "./store";

type BackupFile = {
  app: "sabr";
  version: 1;
  exported_at: string;
  data: ReturnType<typeof readDB>;
  audio: Record<string, { mime: string; base64: string }>;
};

const UNDO_KEY = "daymark-before-restore";

export class PasswordNeeded extends Error {
  constructor() {
    super("This backup is locked with a password");
  }
}

function fileName() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `sabr-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

/** Builds the backup text, locked when a password is given. */
export async function buildBackup(password?: string): Promise<{ name: string; text: string }> {
  const data = readDB();
  const audio: BackupFile["audio"] = {};
  for (const n of data.voice_notes) {
    const blob = await getAudio(n.audio_key).catch(() => undefined);
    if (blob) audio[n.audio_key] = { mime: n.mime, base64: await blobToBase64(blob) };
  }
  const payload: BackupFile = {
    app: "sabr",
    version: 1,
    exported_at: new Date().toISOString(),
    data,
    audio,
  };
  let text = JSON.stringify(payload);
  if (password) text = JSON.stringify(await lockText(text, password));
  return { name: fileName(), text };
}

export function markBackedUp() {
  updateDB((db) => ({
    ...db,
    profile: { ...db.profile, last_backup_at: new Date().toISOString() },
  }));
}

function asFile(b: { name: string; text: string }) {
  return new File([b.text], b.name, { type: "application/json" });
}

export function canShareFiles() {
  if (isNativeShell()) return true;
  try {
    const probe = new File(["x"], "x.json", { type: "application/json" });
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export type BackupResult = {
  message: string;
  /** True only when the file is known to be saved. A share menu can't tell us that. */
  confirmed: boolean;
};

const APP_NAMES: Record<string, string> = {
  "com.google.android.apps.docs": "Drive",
  "nz.mega.android": "MEGA",
  "com.dropbox.android": "Dropbox",
  "com.google.android.gm": "Gmail",
  "com.whatsapp": "WhatsApp",
  "org.telegram.messenger": "Telegram",
};

/** Android can't tell us whether the chosen app saved the file, so we only say it was opened. */
function openedIn(pkg: string | null): string {
  const app = pkg ? APP_NAMES[pkg] : undefined;
  return `Opened in ${app ?? "the app you chose"}. Check there that it saved.`;
}

/** Throws the same error the share plugin uses when the sheet is dismissed. */
function requireChosen(pkg: string) {
  if (!pkg) throw new Error("Share canceled");
  return pkg;
}

/** Opens the phone's share menu (Google Drive, Dropbox, Files…). Throws if it's dismissed. */
export async function shareBackup(password?: string): Promise<BackupResult> {
  const b = await buildBackup(password);
  let pkg: string | null = null;
  if (isNativeShell()) pkg = requireChosen(await shareTextFile(b.name, b.text, "Sabr backup"));
  else await navigator.share({ files: [asFile(b)], title: "Sabr backup" });
  return { message: openedIn(pkg), confirmed: false };
}

/**
 * Saves the backup file to this device. In the Android app it goes to Documents/Sabr, or to
 * the share menu if the phone refuses that folder.
 */
export async function downloadBackup(password?: string): Promise<BackupResult> {
  const b = await buildBackup(password);
  if (isNativeShell()) {
    try {
      const where = await saveTextToPhone(b.name, b.text);
      markBackedUp();
      return { message: `Saved to ${where}`, confirmed: true };
    } catch (e) {
      console.error("Saving to Documents failed, falling back to share", e);
      const pkg = requireChosen(await shareTextFile(b.name, b.text, "Sabr backup"));
      return { message: openedIn(pkg), confirmed: false };
    }
  }
  const file = asFile(b);
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  markBackedUp();
  return { message: "Backup file downloaded", confirmed: true };
}

/** Reads a backup. Throws PasswordNeeded for a locked file without a password. */
export async function openBackup(text: string, password?: string): Promise<BackupFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Sabr backup");
  }
  if (isLocked(parsed)) {
    if (!password) throw new PasswordNeeded();
    return openBackup(await unlockText(parsed, password));
  }
  const b = parsed as Partial<BackupFile>;
  // Files written before the app was renamed carry an old marker (sabrmark, daymark) and still restore.
  if (!["sabr", "sabrmark", "daymark"].includes(b.app as unknown as string) || !b.data)
    throw new Error("That file isn't a Sabr backup");
  return b as BackupFile;
}

/** Merges a backup into this device. Keeps a copy of the current data so it can be undone. */
export async function applyBackup(b: BackupFile) {
  const incoming = normalizeDB(b.data);
  let canUndo = true;
  try {
    localStorage.setItem(UNDO_KEY, JSON.stringify(readDB()));
  } catch {
    canUndo = false;
  }
  for (const [key, a] of Object.entries(b.audio ?? {})) {
    await putAudio(key, base64ToBlob(a.base64, a.mime)).catch(() => {});
  }
  updateDB((db) => mergeDB(db, incoming));
  return {
    canUndo,
    tasks: incoming.tasks.length,
    completions: incoming.completions.length,
    logs: incoming.time_logs.length,
  };
}

/** Puts back the data from just before the last restore. */
export function undoRestore(): boolean {
  const raw = localStorage.getItem(UNDO_KEY);
  if (!raw) return false;
  writeDB(normalizeDB(JSON.parse(raw)));
  localStorage.removeItem(UNDO_KEY);
  return true;
}
