// What each sticky (pinned, hourly) notification should say and when it should appear.
import { habitStrength } from "./habits";
import { missedDays, stickyTimes } from "./reminders";
import { addDays, toDayKey, type DayKey } from "./stats";
import type { Completion, Task } from "./store";
import { formatClock } from "./time-format";

export const MAX_STICKY = 3;

/** "17:00" shown in the person's 12 or 24-hour style. */
export function clockText(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return formatClock(new Date(2000, 0, 1, h ?? 0, m ?? 0));
}
const DAYS = 30;

/** Sticky switches that still matter: unfinished habits and tasks not done yet. */
export function activeSticky(tasks: Task[], completions: Completion[]): Task[] {
  const ever = new Set(completions.map((c) => c.task_id));
  return tasks.filter(
    (t) => t.sticky && !t.archived && (t.kind === "habit" ? !t.finished_at : !ever.has(t.id)),
  );
}

function taskText(t: Task, day: DayKey): string {
  if (!t.due_date) return "Not done yet.";
  const late = missedDays(t.due_date, day);
  if (late) return `Overdue by ${late} day${late === 1 ? "" : "s"}`;
  return t.due_time ? `Due today at ${clockText(t.due_time)}` : "Due today";
}

export function stickyItems(
  tasks: Task[],
  completions: Completion[],
  now: Date,
  id: (k: string) => number,
) {
  const today = toDayKey(now);
  return activeSticky(tasks, completions).map((t) => {
    const habit = t.kind === "habit";
    const done = new Set(completions.filter((c) => c.task_id === t.id).map((c) => c.completed_on));
    const rest = new Set(t.rest_days ?? []);
    const start = [toDayKey(new Date(t.created_at)), ...done].sort()[0]!;
    const texts: Record<DayKey, string> = {};
    for (let i = 0; i < DAYS; i++) {
      const day = addDays(today, i);
      texts[day] = habit
        ? `Day ${done.size + 1} of ${t.goal_days} · strength ${habitStrength(done, start, day, rest)}%`
        : taskText(t, day);
    }
    const skip = new Set([...done, ...rest]);
    return {
      id: id(`${t.id}:sticky`),
      taskId: t.id,
      title: t.title,
      action: habit ? "Check in" : "Done",
      texts,
      quiet: skip.has(today) || (!habit && !!t.due_date && t.due_date > today),
      times: stickyTimes(now, skip, DAYS, habit ? null : t.due_date),
    };
  });
}
