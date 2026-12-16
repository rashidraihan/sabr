import { describe, expect, it } from "vitest";
import {
  addDays,
  bucketHours,
  buildHeatGrid,
  completionRate,
  currentStreak,
  heatLevel,
  isOnDay,
  longestStreak,
  rangeBounds,
} from "./stats";

describe("streaks", () => {
  it("counts consecutive check-in days ending today", () => {
    expect(currentStreak(["2026-11-20", "2026-11-21", "2026-11-22"], "2026-11-22")).toBe(3);
  });
  it("keeps the streak alive through yesterday when today is not checked in yet", () => {
    expect(currentStreak(["2026-11-20", "2026-11-21"], "2026-11-22")).toBe(2);
  });
  it("resets after a missed day", () => {
    expect(currentStreak(["2026-11-19", "2026-11-20"], "2026-11-22")).toBe(0);
  });
  it("finds the longest run across month boundaries", () => {
    expect(
      longestStreak(["2026-10-30", "2026-10-31", "2026-11-01", "2026-11-05", "2026-11-06"]),
    ).toBe(3);
  });
});

describe("heat map", () => {
  it("grades density into 5 levels", () => {
    expect(heatLevel(0, 8)).toBe(0);
    expect(heatLevel(1, 8)).toBe(1);
    expect(heatLevel(8, 8)).toBe(4);
  });
  it("builds 53 week columns of 7 days with the end day in the last column", () => {
    const grid = buildHeatGrid("2026-11-22", new Map([["2026-11-22", 3]]));
    expect(grid).toHaveLength(53);
    expect(grid.every((c) => c.length === 7)).toBe(true);
    const last = grid.at(-1)!;
    expect(last.find((c) => c.day === "2026-11-22")?.count).toBe(3);
    expect(last.find((c) => c.day === addDays("2026-11-22", 1))?.inRange).toBe(false);
  });
});

describe("analytics", () => {
  it("rounds completion rate to a whole percent", () => {
    expect(completionRate(2, 3)).toBe(67);
    expect(completionRate(0, 0)).toBe(0);
  });
  it("weeks start on Monday", () => {
    expect(rangeBounds("week", "2026-11-22")).toEqual({ start: "2026-11-16", end: "2026-11-22" });
  });
  it("buckets logged seconds into hours per weekday", () => {
    const b = bucketHours("week", "2026-11-22", [
      { started_at: "2026-11-16T09:00:00", duration_seconds: 5400, logged_on: "2026-11-16" },
      { started_at: "2026-11-30T09:00:00", duration_seconds: 3600, logged_on: "2026-11-30" },
    ]);
    expect(b[0]).toMatchObject({ label: "Mon", hours: 1.5 });
    expect(b.reduce((s, x) => s + x.hours, 0)).toBe(1.5);
  });
});

describe("day lists", () => {
  const today = "2026-11-22";
  const base = { archived: false, created_at: "2026-11-01T10:00:00" };
  it("shows habits on every day from the day they were created", () => {
    const h = { ...base, kind: "habit", due_date: null };
    expect(isOnDay(h, new Set(), "2026-11-05", today)).toBe(true);
    expect(isOnDay(h, new Set(), "2026-10-30", today)).toBe(false);
    expect(isOnDay(h, new Set(), "2026-11-25", today)).toBe(true);
  });
  it("hides one-off tasks completed on an earlier day", () => {
    const t = { ...base, kind: "task", due_date: null };
    expect(isOnDay(t, new Set(["2026-11-21"]), today, today)).toBe(false);
    expect(isOnDay(t, new Set(["2026-11-21"]), "2026-11-21", today)).toBe(true);
  });
  it("shows a planned task on its future date, not today", () => {
    const t = { ...base, kind: "task", due_date: "2026-11-25" };
    expect(isOnDay(t, new Set(), today, today)).toBe(false);
    expect(isOnDay(t, new Set(), "2026-11-25", today)).toBe(true);
  });
  it("rolls overdue open tasks forward to today", () => {
    const t = { ...base, kind: "task", due_date: "2026-11-20" };
    expect(isOnDay(t, new Set(), today, today)).toBe(true);
    expect(isOnDay(t, new Set(), "2026-11-20", today)).toBe(false);
  });
});
