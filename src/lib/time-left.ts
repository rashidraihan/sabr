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
