// How much of the current day, week, month and year is still ahead, in whole percent.

function left(now: Date, start: Date, end: Date): number {
  const pct = ((end.getTime() - now.getTime()) / (end.getTime() - start.getTime())) * 100;
  return Math.max(0, Math.min(100, Math.floor(pct)));
}

export function timeLeft(now: Date, weekStart: 0 | 1 | 6 = 1) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const mondayOffset = (now.getDay() - weekStart + 7) % 7;
  return {
    day: left(now, new Date(y, m, d), new Date(y, m, d + 1)),
    week: left(now, new Date(y, m, d - mondayOffset), new Date(y, m, d - mondayOffset + 7)),
    month: left(now, new Date(y, m, 1), new Date(y, m + 1, 1)),
    year: left(now, new Date(y, 0, 1), new Date(y + 1, 0, 1)),
  };
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** Time still ahead in each period, in milliseconds. */
export function timeLeftMs(now: Date, weekStart: 0 | 1 | 6 = 1) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const offset = (now.getDay() - weekStart + 7) % 7;
  const t = now.getTime();
  return {
    day: new Date(y, m, d + 1).getTime() - t,
    week: new Date(y, m, d - offset + 7).getTime() - t,
    month: new Date(y, m + 1, 1).getTime() - t,
    year: new Date(y + 1, 0, 1).getTime() - t,
  };
}

/** "42m", "7h 26m", "1d 7h", or "12 days": the unit that reads best for how much is left. */
export function formatLeft(ms: number): string {
  const left = Math.max(0, ms);
  if (left < HOUR) return `${Math.max(1, Math.ceil(left / MIN))}m`;
  if (left < DAY) {
    const h = Math.floor(left / HOUR);
    const m = Math.floor((left % HOUR) / MIN);
    return `${h}h ${m}m`;
  }
  if (left < 2 * DAY) {
    const d = Math.floor(left / DAY);
    const h = Math.floor((left % DAY) / HOUR);
    return `${d}d ${h}h`;
  }
  return `${Math.floor(left / DAY)} days`; // whole days after today's own remainder
}
