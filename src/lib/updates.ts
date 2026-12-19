// Update check for the Android app: compares this build with the newest GitHub release.
// Android never lets a sideloaded app replace itself silently, so "update" means: download the
// new APK and tap Update when the phone asks.
import { isNativeShell, openReleaseLink } from "./native-files";

const REPO = "rashidraihan/sabr";
const APK_NAME = "sabr.apk";

/** The build number baked in by the Build APK workflow (0 outside the APK). */
export const CURRENT_BUILD = Number(typeof __BUILD_NUMBER__ === "string" ? __BUILD_NUMBER__ : "") || 0;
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

/** Starts the APK download in the browser. */
export async function startUpdate(info: UpdateInfo): Promise<boolean> {
  return openReleaseLink(info.url);
}
