// Update check for the Android app: compares this build with the newest GitHub release.
// Android never lets a sideloaded app replace itself silently, so "update" means: download the
// new APK and tap Update when the phone asks.
import { installApk, isNativeShell, openReleaseLink } from "./native-files";

const REPO = "rashidraihan/sabr";
const APK_NAME = "sabr.apk";

/** The build number baked in by the Build APK workflow (0 outside the APK). */
export const CURRENT_BUILD =
  Number(typeof __BUILD_NUMBER__ === "string" ? __BUILD_NUMBER__ : "") || 0;
export const CURRENT_VERSION = `1.0.${CURRENT_BUILD}`;

export type UpdateInfo = { build: number; version: string; url: string };

/** "v1.0.12" -> 12 */
export function parseBuild(tag: string): number | null {
  const m = /^v?\d+\.\d+\.(\d+)$/.exec(tag.trim());
  return m ? Number(m[1]) : null;
}

/** Returns the newer release, or null when this build is current. Throws if GitHub can't be reached. */
export async function checkForUpdate(
  current = CURRENT_BUILD,
  fetchFn: typeof fetch = fetch,
): Promise<UpdateInfo | null> {
  const res = await fetchFn(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const release = (await res.json()) as {
    tag_name?: string;
    assets?: { name?: string; browser_download_url?: string }[];
  };
  const build = parseBuild(release.tag_name ?? "");
  const url = release.assets?.find((a) => a.name === APK_NAME)?.browser_download_url;
  if (build === null || !url || build <= current) return null;
  return { build, version: `1.0.${build}`, url };
}

/** True only inside the Android app, which is the only place updates apply. */
export const canSelfUpdate = () => isNativeShell() && CURRENT_BUILD > 0;

export type UpdateOutcome = "installing" | "needs-permission" | "busy" | "browser" | "failed";

/**
 * Downloads the new APK inside the app and opens Android's installer. Older builds that can't
 * do that fall back to opening the download in the browser.
 */
export async function startUpdate(
  info: UpdateInfo,
  onProgress?: (percent: number) => void,
): Promise<UpdateOutcome> {
  try {
    const result = await installApk(info.url, onProgress);
    if (result !== "unavailable") return result;
    return (await openReleaseLink(info.url)) ? "browser" : "failed";
  } catch {
    return "failed";
  }
}

/** What to tell the person once an update attempt has finished or been refused. */
export function updateMessage(outcome: UpdateOutcome): { text: string; error: boolean } {
  switch (outcome) {
    case "installing":
      return { text: "Ready. Tap Update when your phone asks.", error: false };
    case "browser":
      return { text: "Download opened. When it finishes, tap it and choose Update.", error: false };
    case "needs-permission":
      return {
        text: "Turn on 'Allow from this source' for Sabr, then come back and tap Download again.",
        error: false,
      };
    case "busy":
      return { text: "Already downloading.", error: false };
    default:
      return {
        text: "Couldn't download the update. Check your connection and try again.",
        error: true,
      };
  }
}
