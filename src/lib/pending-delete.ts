// Deleting waits a few seconds so it can be undone (voice recordings can't be restored).
import { useSyncExternalStore } from "react";

let pending: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function set(id: string, on: boolean) {
  const next = new Set(pending);
  if (on) next.add(id);
  else next.delete(id);
  pending = next;
  listeners.forEach((l) => l());
}

/** Hides the item now and runs `remove` after `ms`; the returned function undoes it. */
export function deleteLater(id: string, remove: () => void, ms = 5000) {
  set(id, true);
  timers.set(
    id,
    setTimeout(() => {
      remove();
      set(id, false);
    }, ms),
  );
  return () => {
    clearTimeout(timers.get(id));
    set(id, false);
  };
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function usePendingDeletes() {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => pending,
  );
}
