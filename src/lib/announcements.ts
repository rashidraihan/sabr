// Messages you write in announcements.json on GitHub, and the New Year recap numbers.
import { longestStreak, restDays } from "./stats";
import type { Completion, Task } from "./store";

export type Announcement = {
  id: string;
  title: string;
  message: string;
  emoji?: string;
  from?: string;
  until?: string;
  link?: { label: string; url: string } | undefined;
};

const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0;

/** The first valid message that is current today and hasn't been closed before. */
export function pickAnnouncement(
  data: unknown,
  today: string,
  seen: ReadonlySet<string>,
): Announcement | null {
  if (!Array.isArray(data)) return null;
  for (const a of data as Partial<Announcement>[]) {
    if (!a || !isText(a.id) || !isText(a.title) || !isText(a.message) || seen.has(a.id)) continue;
    if ((a.from && today < a.from) || (a.until && today > a.until)) continue;
    const link = a.link && isText(a.link.label) && /^https:\/\//.test(a.link.url) ? a.link : null;
    return { ...(a as Announcement), link: link ?? undefined };
  }
  return null;
}

export function yearRecap(tasks: Task[], completions: Completion[], year: number) {
  const mine = completions.filter((c) => c.completed_on.startsWith(`${year}-`));
  const habits = tasks
    .filter((t) => t.kind === "habit")
    .map((t) => ({ title: t.title, count: mine.filter((c) => c.task_id === t.id).length }))
    .sort((a, b) => b.count - a.count);
  return {
    checkIns: mine.length,
    bestStreak: longestStreak(
      mine.map((c) => c.completed_on),
      restDays(tasks),
    ),
    topHabit: habits[0]?.count ? habits[0].title : null,
  };
}

export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Still up";
}
