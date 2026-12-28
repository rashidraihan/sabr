// Reminders before a task's due date. Offsets are stored in hours; the due moment is the task's time
// on that day, or 9:00 when it has none.
import { fromDayKey, toDayKey, type DayKey } from "./stats";

export const REMIND_PRESET_DAYS = [90, 60, 30, 21, 17, 7, 3, 2, 1] as const;
export const DUE_HOUR = 9;

type ReminderTask = {
  due_date: string | null;
  due_time?: string | null;
  reminder_at: string | null;
  reminder_sent: boolean;
  remind_before: number[];
  reminders_fired: number[];
};

/** The moment a task is due: its time on that day, or 9:00 when it has no time. */
export function dueMoment(due: DayKey, time?: string | null): Date {
  const d = fromDayKey(due);
  const m = time ? /^(\d{1,2}):(\d{2})$/.exec(time) : null;
  if (m) d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  else d.setHours(DUE_HOUR, 0, 0, 0);
  return d;
}

export function reminderTime(due: DayKey, hoursBefore: number, time?: string | null): Date {
  return new Date(dueMoment(due, time).getTime() - hoursBefore * 3600 * 1000);
}

/** All preset reminders that are still ahead of `now`. */
export function defaultRemindBefore(due: DayKey, now: Date, time?: string | null): number[] {
  return REMIND_PRESET_DAYS.map((d) => d * 24).filter((h) => reminderTime(due, h, time) > now);
}

/** Offsets whose moment has passed and that haven't gone off yet. */
export function dueOffsets(task: ReminderTask, now: Date): number[] {
  const due = task.due_date;
  if (!due) return [];
  return task.remind_before.filter(
    (h) => !task.reminders_fired.includes(h) && reminderTime(due, h, task.due_time) <= now,
  );
}

/** The next reminder coming up for a task, if any. */
export function nextReminder(task: ReminderTask, now: Date): Date | null {
  const times: Date[] = [];
  if (task.reminder_at && !task.reminder_sent) times.push(new Date(task.reminder_at));
  const due = task.due_date;
  if (due)
    for (const h of task.remind_before)
      if (!task.reminders_fired.includes(h)) times.push(reminderTime(due, h, task.due_time));
  const ahead = times.filter((t) => t > now).sort((a, b) => a.getTime() - b.getTime());
  return ahead[0] ?? null;
}

/** "7 days" / "1 day" / "5 hours". */
export function formatBefore(hours: number): string {
  if (hours % 24 === 0) {
    const d = hours / 24;
    return `${d} day${d === 1 ? "" : "s"}`;
  }
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/** A habit's daily reminder is due: time reached today, not fired today, not checked in today. */
export function dailyDue(
  task: { daily_time: string | null; daily_fired_on: string | null },
  today: DayKey,
  now: Date,
  doneToday: boolean,
): boolean {
  if (!task.daily_time || doneToday || task.daily_fired_on === today) return false;
  const [h, m] = task.daily_time.split(":").map(Number);
  const at = new Date(now);
  at.setHours(h ?? 0, m ?? 0, 0, 0);
  return now >= at;
}

export const STICKY_FROM = 8;
export const STICKY_TO = 22;

/** Hourly moments (08:00–22:00) still ahead, leaving out the days in `skip`. */
export function stickyTimes(
  now: Date,
  skip: ReadonlySet<DayKey>,
  days = 30,
  from?: DayKey | null,
): number[] {
  const out: number[] = [];
  for (let d = 0; d < days; d++)
    for (let h = STICKY_FROM; h <= STICKY_TO; h++) {
      const at = new Date(now);
      at.setDate(at.getDate() + d);
      at.setHours(h, 0, 0, 0);
      if (at > now && !skip.has(toDayKey(at)) && (!from || toDayKey(at) >= from))
        out.push(at.getTime());
    }
  return out;
}

/** Days a task is past its date (0 when not missed). */
export function missedDays(due: DayKey | null, today: DayKey): number {
  if (!due || due >= today) return 0;
  return Math.round((fromDayKey(today).getTime() - fromDayKey(due).getTime()) / 86400000);
}

/** The "Tomorrow" quick pick: tomorrow morning at 7:00. */
export const TOMORROW_HOUR = 7;
export function tomorrowMorning(now = new Date()): Date {
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(TOMORROW_HOUR, 0, 0, 0);
  return d;
}
