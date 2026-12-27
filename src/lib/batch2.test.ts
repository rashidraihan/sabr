import { describe, expect, it } from "vitest";
import { habitStrength, restInWeek } from "./habits";
import { stickyTimes } from "./reminders";
import { currentStreak, longestStreak } from "./stats";

describe("batch 2", () => {
  const done = new Set(["2026-12-01", "2026-12-02"]);

  it("loses 5% of current strength on a miss and nothing on a rest day", () => {
    expect(habitStrength(done, "2026-12-01", "2026-12-04")).toBe(18);
    expect(habitStrength(done, "2026-12-01", "2026-12-04", new Set(["2026-12-03"]))).toBe(19);
  });

  it("allows one rest day per week", () => {
    expect(restInWeek(["2026-12-21"], "2026-12-27", 1)).toBe("2026-12-21");
    expect(restInWeek(["2026-12-21"], "2026-12-28", 1)).toBeNull();
  });

  it("keeps a streak across a rest day without counting it", () => {
    const days = ["2026-12-01", "2026-12-03"];
    const rest = new Set(["2026-12-02"]);
    expect(currentStreak(days, "2026-12-03", rest)).toBe(2);
    expect(longestStreak(days, rest)).toBe(2);
  });

  it("plans hourly sticky times and skips finished days", () => {
    const now = new Date(2026, 11, 1, 20, 30);
    expect(stickyTimes(now, new Set(), 1)).toHaveLength(2);
    expect(stickyTimes(now, new Set(["2026-12-01"]), 2)).toHaveLength(15);
  });
});
