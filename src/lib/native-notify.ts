// Android app shell: reminders go through the global Capacitor LocalNotifications plugin.
// No npm package is imported; the shell injects window.Capacitor.
import { reminderTime } from "./reminders";
import { stickyItems } from "./sticky";
import { streakWarnings } from "./streak-warnings";
import { toDayKey } from "./stats";
import type { Completion, Task } from "./store";

type Pending = { notifications: { id: number }[] };
type LocalNotificationsPlugin = {
  checkPermissions(): Promise<{ display: string }>;
  requestPermissions(): Promise<{ display: string }>;
  schedule(o: { notifications: unknown[] }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<unknown>;
  getPending(): Promise<Pending>;
};

function plugin(): LocalNotificationsPlugin | undefined {
  if (typeof window === "undefined") return undefined;
  const cap = (
    window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, unknown> };
    }
  ).Capacitor;
  if (!cap?.isNativePlatform?.()) return undefined;
  return cap.Plugins?.["LocalNotifications"] as LocalNotificationsPlugin | undefined;
}

export const isNativeApp = () => !!plugin();

const asPerm = (d: string): NotificationPermission =>
  d === "granted" ? "granted" : d === "denied" ? "denied" : "default";

export async function nativePermission(): Promise<NotificationPermission> {
  try {
    return asPerm((await plugin()!.checkPermissions()).display);
  } catch {
    return "default";
  }
}

export async function nativeRequestPermission(): Promise<NotificationPermission> {
  try {
    return asPerm((await plugin()!.requestPermissions()).display);
  } catch {
    return "denied";
  }
}

/** Stable positive 31-bit id from a reminder key. */
export function reminderId(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  return h & 0x7fffffff || 1;
}

/** Every upcoming reminder as { id, at, body } for the given data. */
export function upcomingReminders(tasks: Task[], completions: Completion[], now: Date) {
  const done = new Set(completions.map((c) => c.task_id));
  const out: { id: number; task: Task; at: Date; body: string }[] = [];
  for (const t of tasks) {
    if (t.kind === "task" && done.has(t.id)) continue;
    if (t.reminder_at && !t.reminder_sent) {
      const at = new Date(t.reminder_at);
      if (at > now) out.push({ id: reminderId(`${t.id}:at`), task: t, at, body: "Reminder" });
    }
    if (t.kind === "task" && t.due_date)
      for (const h of t.remind_before) {
        const at = reminderTime(t.due_date, h, t.due_time);
        if (at > now && !t.reminders_fired.includes(h))
          out.push({ id: reminderId(`${t.id}:before:${h}`), task: t, at, body: "Due soon" });
      }
    if (t.kind === "habit" && t.daily_time) {
      // Next 7 daily check-ins (re-planned every time the app opens).
      const [hh, mm] = t.daily_time.split(":").map(Number);
      const doneToday = completions.some(
        (c) => c.task_id === t.id && c.completed_on === toDayKey(now),
      );
      for (let d = doneToday ? 1 : 0; d < 7; d++) {
        const at = new Date(now);
        at.setDate(at.getDate() + d);
        at.setHours(hh ?? 0, mm ?? 0, 0, 0);
        if (at > now && !t.rest_days?.includes(toDayKey(at)))
          out.push({
            id: reminderId(`${t.id}:daily:${d}:${at.toDateString()}`),
            task: t,
            at,
            body: "Daily check-in",
          });
      }
    }
  }
  return out;
}

type StickyPlugin = {
  set(o: { items: ReturnType<typeof stickyItems> }): Promise<unknown>;
  takeDone(): Promise<{ taskId?: string }>;
  fullscreen(o: { on: boolean }): Promise<unknown>;
};

const stickyPlugin = () =>
  (window as unknown as { Capacitor?: { Plugins?: { Sticky?: StickyPlugin } } }).Capacitor?.Plugins
    ?.Sticky;

/** The task whose "Done" / "Check in" notification button was just tapped, if any. */
export async function takeStickyDone(): Promise<string | undefined> {
  try {
    return (await stickyPlugin()?.takeDone())?.taskId;
  } catch {
    return undefined;
  }
}

/** Hides or restores the phone's status bar (Android app only). */
export function setFullscreen(on: boolean) {
  void stickyPlugin()
    ?.fullscreen?.({ on })
    ?.catch(() => {
      /* older app build */
    });
}

/** Hands the sticky list to the app's own Android plugin (android-plugin/StickyPlugin.java). */
async function syncSticky(tasks: Task[], completions: Completion[]) {
  try {
    await stickyPlugin()?.set({
      items: stickyItems(tasks, completions, new Date(), reminderId),
    });
  } catch {
    /* older app build without the plugin */
  }
}

let last = "";
/** Cancel what's pending and schedule the current set. Safe to call often. */
export async function syncNativeReminders(tasks: Task[], completions: Completion[]) {
  const p = plugin();
  if (!p) return;
  void syncSticky(tasks, completions);
  const now = new Date();
  const list = [
    ...upcomingReminders(tasks, completions, now).map((r) => ({
      id: r.id,
      at: r.at,
      title: r.task.title,
      body: r.body,
      url: `/tasks/${r.task.id}`,
    })),
    ...streakWarnings(tasks, completions, now).map((w) => ({
      id: reminderId(w.key),
      at: w.at,
      title: w.title,
      body: w.body,
      url: "/today",
    })),
  ];
  const sig = JSON.stringify(list.map((r) => [r.id, +r.at, r.title, r.body]));
  if (sig === last) return;
  try {
    const pending = await p.getPending();
    if (pending.notifications.length)
      await p.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    if (list.length)
      await p.schedule({
        notifications: list.map((r) => ({
          id: r.id,
          title: r.title,
          body: r.body,
          schedule: { at: r.at, allowWhileIdle: true },
          // The white Sabr shape for the status bar (added to the Android project at build time).
          smallIcon: "ic_stat_sabr",
          iconColor: "#1D9E75",
          extra: { url: r.url },
        })),
      });
    last = sig;
  } catch {
    /* permission not granted yet: try again on the next change */
  }
}
