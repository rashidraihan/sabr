// Pure date/stat helpers. Day keys are local calendar dates "YYYY-MM-DD".

export type DayKey = string;

export function toDayKey(d: Date): DayKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromDayKey(key: DayKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = fromDayKey(key);
  d.setDate(d.getDate() + n);
  return toDayKey(d);
}

/**
 * Consecutive active days ending today. If today has no check-in yet, the streak still counts
 * through yesterday. Rest days don't add to it and don't break it.
 */
export function currentStreak(
  days: Iterable<DayKey>,
  today: DayKey,
  rest: ReadonlySet<DayKey> = new Set(),
): number {
  const set = new Set(days);
  let d = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(d) || rest.has(d)) {
    if (set.has(d)) n++;
    d = addDays(d, -1);
  }
  return n;
}

export function longestStreak(
  days: Iterable<DayKey>,
  rest: ReadonlySet<DayKey> = new Set(),
): number {
  const set = new Set(days);
  let best = 0;
  let run = 0;
  let prev: DayKey | null = null;
  for (const d of [...set].sort()) {
    let next: DayKey | null = prev ? addDays(prev, 1) : null;
    while (next && next < d && rest.has(next)) next = addDays(next, 1);
    run = next === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** 0 = none, 1-4 = increasing density relative to the busiest day. */
export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0;
  const ratio = count / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

export type HeatCell = { day: DayKey; count: number; inRange: boolean };

/** First day of the week: 0 = Sunday, 1 = Monday, 6 = Saturday. */
export type WeekStart = 0 | 1 | 6;
export const WEEK_STARTS: { id: WeekStart; label: string }[] = [
  { id: 6, label: "Saturday" },
  { id: 0, label: "Sunday" },
  { id: 1, label: "Monday" },
];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Days since the start of the week containing `d`. */
export function weekOffset(d: Date, weekStart: WeekStart): number {
  return (d.getDay() - weekStart + 7) % 7;
}

/** Short weekday names in week order, e.g. Sat, Sun, Mon… */
export function weekdayLabels(weekStart: WeekStart): string[] {
  return Array.from({ length: 7 }, (_, i) => DAY_NAMES[(weekStart + i) % 7]!);
}

/**
 * GitHub-style grid: columns are weeks, rows are weekdays in week order.
 * Covers `start`..`end` (default: the 365 days ending at `end`); other cells are out of range.
 */
export function buildHeatGrid(
  end: DayKey,
  counts: Map<DayKey, number>,
  opts: { start?: DayKey; weekStart?: WeekStart } = {},
): HeatCell[][] {
  const ws = opts.weekStart ?? 0;
  const start = opts.start ?? addDays(end, -364);
  const first = addDays(start, -weekOffset(fromDayKey(start), ws));
  const last = addDays(end, 6 - weekOffset(fromDayKey(end), ws));
  const grid: HeatCell[][] = [];
  for (let wk = first; wk <= last; wk = addDays(wk, 7)) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const day = addDays(wk, d);
      col.push({ day, count: counts.get(day) ?? 0, inRange: day <= end && day >= start });
    }
    grid.push(col);
  }
  return grid;
}

export type ActivePeak = { label: string; count: number } | null;

/** The busiest single day, week, month and year by number of check-ins. */
export function mostActive(counts: Map<DayKey, number>, weekStart: WeekStart) {
  const tally = (keyOf: (d: DayKey) => string) => {
    const m = new Map<string, number>();
    for (const [d, n] of counts) if (n > 0) m.set(keyOf(d), (m.get(keyOf(d)) ?? 0) + n);
    let best: { key: string; count: number } | null = null;
    for (const [key, count] of m) if (!best || count > best.count) best = { key, count };
    return best;
  };
  const fmt = (d: DayKey, o: Intl.DateTimeFormatOptions) =>
    fromDayKey(d).toLocaleDateString(undefined, o);
  const day = tally((d) => d);
  const week = tally((d) => addDays(d, -weekOffset(fromDayKey(d), weekStart)));
  const month = tally((d) => d.slice(0, 7));
  const year = tally((d) => d.slice(0, 4));
  return {
    day: day && {
      label: fmt(day.key, { month: "short", day: "numeric", year: "numeric" }),
      count: day.count,
    },
    week: week && {
      label: `Week of ${fmt(week.key, { month: "short", day: "numeric", year: "numeric" })}`,
      count: week.count,
    },
    month: month && {
      label: fmt(`${month.key}-01`, { month: "long", year: "numeric" }),
      count: month.count,
    },
    year: year && { label: year.key, count: year.count },
  } satisfies Record<string, ActivePeak>;
}

export function completionRate(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

/** Colour of the to-do progress bar: under 50% red, under 70% yellow, otherwise green. */
export function progressTone(pct: number): "low" | "mid" | "high" {
  if (pct < 50) return "low";
  if (pct < 70) return "mid";
  return "high";
}

export type Range = "day" | "week" | "month" | "year";

/** Inclusive [start, end] day keys of the period containing `anchor`. Weeks start Monday unless set. */
export function rangeBounds(
  range: Range,
  anchor: DayKey,
  weekStart: WeekStart = 1,
): { start: DayKey; end: DayKey } {
  const d = fromDayKey(anchor);
  if (range === "day") return { start: anchor, end: anchor };
  if (range === "week") {
    const start = addDays(anchor, -weekOffset(d, weekStart));
    return { start, end: addDays(start, 6) };
  }
  if (range === "month") {
    const start = toDayKey(new Date(d.getFullYear(), d.getMonth(), 1));
    const end = toDayKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    return { start, end };
  }
  return {
    start: toDayKey(new Date(d.getFullYear(), 0, 1)),
    end: toDayKey(new Date(d.getFullYear(), 11, 31)),
  };
}

export function shiftAnchor(range: Range, anchor: DayKey, dir: 1 | -1): DayKey {
  const d = fromDayKey(anchor);
  if (range === "day") return addDays(anchor, dir);
  if (range === "week") return addDays(anchor, dir * 7);
  if (range === "month") return toDayKey(new Date(d.getFullYear(), d.getMonth() + dir, 1));
  return toDayKey(new Date(d.getFullYear() + dir, 0, 1));
}

export type TimeLogLike = { started_at: string; duration_seconds: number; logged_on: DayKey };
export type HoursBucket = { key: string; label: string; hours: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Buckets logged time: day → hours of day, week → weekdays, month → dates, year → months. */
export function bucketHours(
  range: Range,
  anchor: DayKey,
  logs: TimeLogLike[],
  weekStart: WeekStart = 1,
): HoursBucket[] {
  const { start, end } = rangeBounds(range, anchor, weekStart);
  const inRange = logs.filter((l) => l.logged_on >= start && l.logged_on <= end);
  let buckets: HoursBucket[];
  let keyOf: (l: TimeLogLike) => string;
  if (range === "day") {
    buckets = Array.from({ length: 24 }, (_, h) => ({ key: String(h), label: `${h}`, hours: 0 }));
    keyOf = (l) => String(new Date(l.started_at).getHours());
  } else if (range === "week") {
    buckets = weekdayLabels(weekStart).map((label, i) => ({
      key: addDays(start, i),
      label,
      hours: 0,
    }));
    keyOf = (l) => l.logged_on;
  } else if (range === "month") {
    const days = fromDayKey(end).getDate();
    buckets = Array.from({ length: days }, (_, i) => ({
      key: addDays(start, i),
      label: String(i + 1),
      hours: 0,
    }));
    keyOf = (l) => l.logged_on;
  } else {
    buckets = MONTHS.map((label, i) => ({ key: String(i), label, hours: 0 }));
    keyOf = (l) => String(fromDayKey(l.logged_on).getMonth());
  }
  const index = new Map(buckets.map((b) => [b.key, b]));
  for (const l of inRange) {
    const b = index.get(keyOf(l));
    if (b) b.hours += l.duration_seconds / 3600;
  }
  return buckets.map((b) => ({ ...b, hours: Math.round(b.hours * 100) / 100 }));
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
}

export type TaskLike = {
  kind: string;
  due_date: string | null;
  archived: boolean;
  created_at: string;
  finished_at?: string | null;
};

/**
 * Which items belong on a given day:
 * - habits: every day from the day they were created until their goal is reached
 *   (and any day they were checked);
 * - one-off tasks: the day they were completed; otherwise their planned date, and
 *   while still open, today (undated or overdue tasks roll forward to today).
 */
export function isOnDay(
  task: TaskLike,
  completedDays: Set<DayKey>,
  day: DayKey,
  today: DayKey,
): boolean {
  if (task.archived) return false;
  if (completedDays.has(day)) return true;
  if (task.kind === "habit") {
    if (day < toDayKey(new Date(task.created_at))) return false;
    // A habit that reached its goal leaves the daily list from that day on.
    return !task.finished_at || day < toDayKey(new Date(task.finished_at));
  }
  if (completedDays.size > 0) return false;
  if (day === today) return task.due_date === null || task.due_date <= today;
  return task.due_date === day && day > today;
}

/** Every rest day taken on any habit. */
export function restDays(tasks: { rest_days?: string[] }[]): Set<DayKey> {
  return new Set(tasks.flatMap((t) => t.rest_days ?? []));
}
