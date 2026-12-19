// Android app shell: saving and sharing files through the Capacitor Filesystem and Share
// plugins. No npm package is imported; the shell injects window.Capacitor.

type Cap = {
  isNativePlatform?: () => boolean;
  Plugins?: Record<string, unknown>;
  registerPlugin?: (name: string) => unknown;
};
type FilesystemPlugin = {
  writeFile(o: {
    path: string;
    data: string;
    directory?: string;
    encoding?: string;
    recursive?: boolean;
  }): Promise<{ uri: string }>;
};
type OpenDocumentPlugin = {
  pick(): Promise<{ text: string }>;
  openUrl(o: { url: string }): Promise<void>;
};
type AppUpdatePlugin = {
  install(o: { url: string }): Promise<void>;
  addListener(
    event: "progress",
    cb: (data: { percent: number }) => void,
  ): Promise<{ remove(): Promise<void> }>;
};
type SharePlugin = {
  share(o: { title?: string; dialogTitle?: string; files?: string[] }): Promise<unknown>;
};

const proxies: Record<string, unknown> = {};

function plugin<T>(name: string): T | undefined {
  if (typeof window === "undefined") return undefined;
  const cap = (window as unknown as { Capacitor?: Cap }).Capacitor;
  if (!cap?.isNativePlatform?.()) return undefined;
  return (cap.Plugins?.[name] ?? (proxies[name] ??= cap.registerPlugin?.(name))) as T | undefined;
}

export const isNativeShell = () => {
  if (typeof window === "undefined") return false;
  return !!(window as unknown as { Capacitor?: Cap }).Capacitor?.isNativePlatform?.();
};

/** True when the person dismissed the share sheet instead of picking a place. */
export const isShareCancel = (e: unknown) =>
  /cancel|dismiss/i.test(e instanceof Error ? e.message : String(e));

/** Writes a text file into the phone's Documents/Sabr folder. Returns its visible path. */
export async function saveTextToPhone(name: string, text: string): Promise<string> {
  const fs = plugin<FilesystemPlugin>("Filesystem");
  if (!fs) throw new Error("Saving files isn't available here");
  await fs.writeFile({
    path: `Sabr/${name}`,
    data: text,
    directory: "DOCUMENTS",
    encoding: "utf8",
    recursive: true,
  });
  return `Documents/Sabr/${name}`;
}

/**
 * Opens the Android share sheet for a text file (Google Drive, Dropbox, Files, …).
 * Returns the package name of the app the person picked, or "" if they picked none.
 * Android never says whether that app then saved the file.
 */
export async function shareTextFile(name: string, text: string, title: string): Promise<string> {
  const fs = plugin<FilesystemPlugin>("Filesystem");
  const share = plugin<SharePlugin>("Share");
  if (!fs || !share) throw new Error("Sharing isn't available here");
  const { uri } = await fs.writeFile({
    path: name,
    data: text,
    directory: "CACHE",
    encoding: "utf8",
  });
  const res = (await share.share({ title, dialogTitle: title, files: [uri] })) as
    | { activityType?: string }
    | undefined;
  return res?.activityType ?? "";
}

/**
 * Opens Android's document picker (phone storage, Google Drive, Dropbox…) and returns the
 * chosen file's text, or null if the person backed out. Returns undefined when the app has no
 * such picker (an older build, or a browser), so the caller can use a normal file input.
 */
export async function pickBackupText(): Promise<string | null | undefined> {
  const picker = plugin<OpenDocumentPlugin>("OpenDocument");
  if (!picker) return undefined;
  try {
    return (await picker.pick()).text;
  } catch (e) {
    if (isShareCancel(e)) return null;
    throw e;
  }
}

/** Opens a Sabr release link in the phone's browser. False if the app has no way to do it. */
export async function openReleaseLink(url: string): Promise<boolean> {
  const picker = plugin<OpenDocumentPlugin>("OpenDocument");
  if (!picker) return false;
  await picker.openUrl({ url });
  return true;
}

export type InstallResult = "installing" | "needs-permission" | "busy" | "unavailable";

/**
 * Downloads an APK inside the app and opens Android's installer. "unavailable" means this
 * build has no installer (an older APK), so the caller can fall back to the browser.
 */
export async function installApk(
  url: string,
  onProgress?: (percent: number) => void,
): Promise<InstallResult> {
  const updater = plugin<AppUpdatePlugin>("AppUpdate");
  if (!updater) return "unavailable";
  const listener = onProgress
    ? await updater.addListener("progress", (d) => onProgress(d.percent))
    : undefined;
  try {
    await updater.install({ url });
    return "installing";
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "NEEDS_PERMISSION") return "needs-permission";
    if (code === "BUSY") return "busy";
    throw e;
  } finally {
    await listener?.remove().catch(() => {});
  }
}
