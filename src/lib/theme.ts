export type ThemePref = "light" | "dark" | "system";
const KEY = "daymark-theme";
const THEME_EVENT = "sabrmark-theme-change";
let transitionTimer: number | undefined;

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

export function applyThemePref(pref: ThemePref) {
  const dark =
    pref === "dark" ||
    (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  if (root.classList.contains("dark") !== dark) {
    // Change colours synchronously; never wait for a render, frame, or storage write.
    root.dataset['themeChanging'] = "true";
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => delete root.dataset['themeChanging'], 260);
    root.classList.toggle("dark", dark);
  }
  root.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", getComputedStyle(root).getPropertyValue("--background").trim());
  try { localStorage.setItem(KEY, pref); } catch { /* Theme still works if storage is unavailable. */ }
  window.dispatchEvent(new Event(THEME_EVENT));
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
