// Evening "your streak is at risk" alerts for the Android app.
import { addDays, currentStreak, fromDayKey, restDays, toDayKey } from "./stats";
import type { Completion, Task } from "./store";

/**
 * 20:00 and 23:00 on the next day that has nothing done yet: today, or tomorrow once
 * today is covered. Re-planned on every change, so finishing something cancels them.
 */
export function streakWarnings(tasks: Task[], completions: Completion[], now: Date) {
  const days = new Set(completions.map((c) => c.completed_on));
  const rest = restDays(tasks);
  const today = toDayKey(now);
  const day = days.has(today) ? addDays(today, 1) : today;
  const streak = currentStreak(days, today, rest);
  if (!streak || rest.has(day)) return [];
  const alerts = [
    {
      hour: 20,
      title: `🔥 ${streak}-day streak on the line`,
      body: "One win today saves it.",
    },
    { hour: 23, title: "⏳ Final hour", body: `Don’t lose ${streak} days now.` },
  ];
  return alerts
    .map((a) => {
      const at = fromDayKey(day);
      at.setHours(a.hour, 0, 0, 0);
      return { key: `streak:${day}:${a.hour}`, at, title: a.title, body: a.body };
    })
    .filter((a) => a.at > now);
}
