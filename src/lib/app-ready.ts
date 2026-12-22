// The opening screen should stay clean. Reminders and update notices that arrive while it shows
// wait here, and appear one after another once the Today page is on screen.

let ready = false;
const waiting: Array<() => void> = [];

export function setAppReady(value = true) {
  if (value === ready) return;
  ready = value;
  if (!ready) return;
  waiting.splice(0).forEach((job, i) => window.setTimeout(job, 500 + i * 450));
}

/** Runs now if the app is showing its pages, otherwise right after the opening screen. */
export function whenAppReady(job: () => void) {
  if (ready) job();
  else waiting.push(job);
}

/** Test helper: back to "opening screen is showing". */
export function resetAppReady() {
  ready = false;
  waiting.length = 0;
}
