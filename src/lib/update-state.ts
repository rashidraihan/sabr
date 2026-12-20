// Remembers that a newer Sabr is waiting, so the Profile tab can show a dot without
// asking GitHub again. The dot clears itself once the installed build catches up.
import { useMemo, useSyncExternalStore } from "react";
import { CURRENT_BUILD, type UpdateInfo } from "./updates";

const KEY = "sabr-update-available";
const EVENT = "sabr-update-changed";

export function saveUpdate(info: UpdateInfo | null) {
  try {
    if (info) localStorage.setItem(KEY, JSON.stringify(info));
    else localStorage.removeItem(KEY);
  } catch {
    /* Storage may be blocked; the dot just won't show. */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** The saved update, or null if there is none or this build is already that new. */
export function parseSavedUpdate(raw: string | null, current = CURRENT_BUILD): UpdateInfo | null {
  if (!raw) return null;
  try {
    const info = JSON.parse(raw) as Partial<UpdateInfo>;
    if (
      typeof info.build !== "number" ||
      typeof info.version !== "string" ||
      typeof info.url !== "string" ||
      info.build <= current
    )
      return null;
    return { build: info.build, version: info.version, url: info.url };
  } catch {
    return null;
  }
}

function snapshot(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const readUpdate = () => parseSavedUpdate(snapshot());

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useAvailableUpdate(): UpdateInfo | null {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => parseSavedUpdate(raw), [raw]);
}
