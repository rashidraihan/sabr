export type ThemePref = "light" | "dark" | "system";
const KEY = "daymark-theme";
const THEME_EVENT = "sabr-theme-change";

/** Inline, runs before paint so the page never flashes the wrong theme. */
export const themeBootScript = `(function(){var p="system";try{p=localStorage.getItem("${KEY}")||p;}catch(e){}var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";})();`;

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

type DocWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<unknown> };
};

/**
 * Switches the whole screen at once. Colour transitions on individual elements are frozen
 * (see styles.css) so the page background, cards and small boxes can't finish at different
 * times. Where the browser supports view transitions, the old and new screens cross-fade as
 * one picture; elsewhere the switch is instant.
 */
export function applyThemePref(pref: ThemePref) {
  const dark =
    pref === "dark" ||
    (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  const changed = root.classList.contains("dark") !== dark;

  const apply = () => {
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", getComputedStyle(root).getPropertyValue("--background").trim());
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  try {
    localStorage.setItem(KEY, pref);
  } catch {
    /* Theme still works if storage is unavailable. */
  }

  if (!changed) {
    apply();
    return;
  }

  root.dataset["themeChanging"] = "true";
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    void root.offsetHeight; // apply the new colours before transitions come back
    window.setTimeout(() => delete root.dataset["themeChanging"], 30);
  };
  window.setTimeout(release, 1000); // safety net

  const doc = document as DocWithViewTransition;
  const smooth =
    typeof doc.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (smooth) {
    try {
      const transition = doc.startViewTransition!(apply);
      void transition.finished.then(release, release);
      return;
    } catch {
      /* fall back to an instant switch */
    }
  }
  apply();
  release();
}

export function subscribeTheme(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) applyThemePref(readThemePref());
  };
  window.addEventListener("storage", onStorage);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    if (readThemePref() === "system") applyThemePref("system");
  };
  media.addEventListener("change", onSystemChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onSystemChange);
  };
}

export function readDarkTheme() {
  return document.documentElement.classList.contains("dark");
}
