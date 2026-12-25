// A task's "when": a date, an optional time, and up to three earlier reminders.
import { reminderTime, tomorrowMorning } from "./reminders";
import { fromDayKey, toDayKey, type DayKey } from "./stats";
import { formatClock } from "./time-format";

/** Suggestions for "Remind me earlier", counted back from the due moment. */
export const SUGGESTED_BEFORE = [
  { hours: 24, label: "1 day" },
  { hours: 72, label: "3 days" },
  { hours: 168, label: "1 week" },
  { hours: 336, label: "2 weeks" },
  { hours: 504, label: "3 weeks" },
  { hours: 720, label: "1 month" },
] as const;
export const MAX_REMINDERS = 3;

export type When = { day: DayKey; time: string | null; offsets: number[] };

const pad = (n: number) => String(n).padStart(2, "0");
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Only suggestions whose reminder would still be ahead of `now`. */
export function suggestionsFor(day: DayKey, time: string | null, now: Date) {
  return SUGGESTED_BEFORE.filter((s) => reminderTime(day, s.hours, time) > now);
}

type WhenTask = {
  due_date: string | null;
  due_time?: string | null;
  reminder_at: string | null;
  remind_before: number[];
};

/** Where the pop-up starts: the saved date and time, or today. Older reminders are folded in. */
export function initialWhen(task: WhenTask, now: Date): When {
  let day: DayKey | null = task.due_date;
  let time: string | null = task.due_time ?? null;
  if (task.reminder_at) {
    const r = new Date(task.reminder_at);
    if (!day) {
      day = toDayKey(r);
      time = hhmm(r);
    } else if (!time && toDayKey(r) === day) {
      time = hhmm(r);
    }
  }
  return {
    day: day ?? toDayKey(now),
    time,
    offsets: [...task.remind_before].sort((a, b) => b - a),
  };
}

/** True when the task has a date (or an older one-off reminder that gives it one). */
export function hasWhen(task: WhenTask): boolean {
  return !!(task.due_date || task.reminder_at);
}

/** What to store when the pop-up is saved. A time means a reminder at that moment. */
export function whenPatch(w: When, now: Date) {
  const offsets = [...new Set(w.offsets)].sort((a, b) => b - a);
  let at: Date | null = null;
  const m = w.time ? /^(\d{1,2}):(\d{2})$/.exec(w.time) : null;
  if (m) {
    at = fromDayKey(w.day);
    at.setHours(Number(m[1]), Number(m[2]), 0, 0);
  }
  return {
    due_date: w.day as string | null,
    due_time: w.time,
    reminder_at: at ? at.toISOString() : null,
    // A time that is already behind us shouldn't fire the moment it's saved.
    reminder_sent: at ? at <= now : false,
    remind_before: offsets,
    reminders_fired: offsets.filter((h) => reminderTime(w.day, h, w.time) <= now),
  };
}

/** Removing the date takes its time and reminders with it. */
export const CLEAR_WHEN = {
  due_date: null,
  due_time: null,
  reminder_at: null,
  reminder_sent: false,
  remind_before: [] as number[],
  reminders_fired: [] as number[],
};

export type QuickTime = "15" | "30" | "60" | "tomorrow";

/** The time shortcuts: In 15 min, In 30 min, In 1 hour, Tomorrow 7:00. */
export function quickWhen(kind: QuickTime, now: Date): { day: DayKey; time: string } {
  const d =
    kind === "tomorrow" ? tomorrowMorning(now) : new Date(now.getTime() + Number(kind) * 60000);
  return { day: toDayKey(d), time: hhmm(d) };
}

const dayText = (day: DayKey) =>
  fromDayKey(day).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

/** Chip text: "Fri, Dec 25", "Fri, Dec 25 · 08:00", or "Missed · Mon, Dec 21". */
export function whenLabel(
  day: DayKey,
  time: string | null,
  today: DayKey,
  missed: boolean,
): string {
  const date = day === today && !missed ? "Today" : dayText(day);
  const clock = time
    ? ` · ${formatClock(new Date(2000, 0, 1, ...(time.split(":").map(Number) as [number, number])))}`
    : "";
  return `${missed ? "Missed · " : ""}${date}${clock}`;
}

/** "Sat, Jan 16 · 08:00" for a reminder's moment. */
export function momentText(d: Date): string {
  return `${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · ${formatClock(d)}`;
}
