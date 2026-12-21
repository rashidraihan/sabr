// Pickers, menus and sheets open in a layer outside the page, so they can't see the page's
// section colour. The layout copies the active section onto <body>, where every layer inherits it.
// A page can override it (a habit's detail page uses the Habits colour).
import { useSyncExternalStore } from "react";

let override: string | null = null;
const listeners = new Set<() => void>();

export function setSectionOverride(section: string | null) {
  if (override === section) return;
  override = section;
  listeners.forEach((l) => l());
}

export function useSectionOverride(): string | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => override,
    () => null,
  );
}
