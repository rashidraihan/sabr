// Habit rules: goals, the 3-slot limit, ranks and strength. Pure functions, easy to test.
import { addDays, fromDayKey, weekOffset, type DayKey, type WeekStart } from "./stats";

/** At most this many habits can be in progress at once. */
export const HABIT_LIMIT = 3;
/** Goal choices offered first (days of check-ins). People can also type their own. */
export const GOAL_PRESETS = [7, 14, 21, 90] as const;
export const DEFAULT_GOAL = 21;
export const MIN_GOAL = 3;
export const MAX_GOAL = 365;

type HabitLike = { kind: string; archived: boolean; finished_at: string | null };

/** Habits still working toward their goal. Each one uses a slot. */
export function activeHabits<T extends HabitLike>(tasks: T[]): T[] {
  return tasks.filter((t) => t.kind === "habit" && !t.archived && !t.finished_at);
}

export function canAddHabit(tasks: HabitLike[]): boolean {
  return activeHabits(tasks).length < HABIT_LIMIT;
}

export function clampGoal(days: number): number {
  if (!Number.isFinite(days)) return DEFAULT_GOAL;
  return Math.min(MAX_GOAL, Math.max(MIN_GOAL, Math.round(days)));
}

/** The next default goal after reaching one (7 → 14 → 21 → 90 → double). */
export function nextGoal(current: number): number {
  return GOAL_PRESETS.find((g) => g > current) ?? clampGoal(current * 2);
}

/** Ranks from first check-in to goal reached. */
export const RANKS = [
  { id: "iron", name: "Iron" },
  { id: "bronze", name: "Bronze" },
  { id: "silver", name: "Silver" },
  { id: "gold", name: "Gold" },
  { id: "platinum", name: "Platinum" },
  { id: "diamond", name: "Diamond" },
  { id: "ascendant", name: "Ascendant" },
  { id: "immortal", name: "Immortal" },
  { id: "radiant", name: "Radiant" },
] as const;

export type Rank = (typeof RANKS)[number];
const TOP = RANKS.length - 1;

/** Rank index from check-ins: Iron at the start, Radiant exactly when the goal is reached. */
export function rankIndex(checkIns: number, goal: number): number {
  if (goal <= 0 || checkIns >= goal) return TOP;
  return Math.max(0, Math.floor((checkIns / goal) * TOP));
}

/** Check-ins needed to reach rank `i` for a given goal. */
export function checkInsForRank(i: number, goal: number): number {
  if (i >= TOP) return goal;
  return Math.ceil((i * goal) / TOP);
}

/** A done day closes 10% of the gap to 100%; a missed day loses 5% of the current strength. */
export const STRENGTH_GAIN = 0.1;
export const STRENGTH_LOSS = 0.05;

const NONE: ReadonlySet<DayKey> = new Set();

/** Strength (0–1) after every day from `start` to `end`. Rest days change nothing. */
function strengthThrough(
  done: Set<DayKey>,
  start: DayKey,
  end: DayKey,
  rest: ReadonlySet<DayKey>,
): number {
  let s = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) {
    if (done.has(d)) s += STRENGTH_GAIN * (1 - s);
    else if (!rest.has(d)) s -= STRENGTH_LOSS * s;
  }
  return s;
}

/** Habit strength 0–100. The last day only counts once it's checked (it isn't over yet). */
export function habitStrength(
  done: Set<DayKey>,
  start: DayKey,
  end: DayKey,
  rest: ReadonlySet<DayKey> = NONE,
): number {
  const last = done.has(end) ? end : addDays(end, -1);
  return Math.round(strengthThrough(done, start, last, rest) * 100);
}

/** How much strength moved on the latest counted day (up after a check-in, down after a miss). */
export function strengthChange(
  done: Set<DayKey>,
  start: DayKey,
  end: DayKey,
  rest: ReadonlySet<DayKey> = NONE,
): number {
  let last = done.has(end) ? end : addDays(end, -1);
  while (last >= start && rest.has(last) && !done.has(last)) last = addDays(last, -1);
  if (last < start) return 0;
  const after = Math.round(strengthThrough(done, start, last, rest) * 100);
  const before = Math.round(strengthThrough(done, start, addDays(last, -1), rest) * 100);
  return after - before;
}

/** The rest day already taken in the week containing `day`, if any (one per week). */
export function restInWeek(rest: DayKey[], day: DayKey, weekStart: WeekStart): DayKey | null {
  const first = addDays(day, -weekOffset(fromDayKey(day), weekStart));
  const last = addDays(first, 6);
  return rest.find((d) => d >= first && d <= last) ?? null;
}
