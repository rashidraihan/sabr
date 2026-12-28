import { describe, expect, it } from "vitest";
import { habitStrength, restInWeek } from "./habits";
import { stickyTimes } from "./reminders";
import { activeSticky, stickyItems } from "./sticky";
import type { Task } from "./store";
import { currentStreak, longestStreak } from "./stats";

describe("sticky items", () => {
  const task = (over: object) =>
    ({
      id: "a",
      title: "T",
      kind: "task",
      sticky: true,
      archived: false,
      due_date: "2026-12-03",
      goal_days: 21,
      finished_at: null,
      created_at: "2026-12-01T06:00:00",
      ...over,
    }) as Task;

  it("starts a task on its due date and drops it once done", () => {
    const now = new Date(2026, 11, 1, 12);
    const [item] = stickyItems([task({})], [], now, () => 1);
    expect(item!.quiet).toBe(true);
    expect(new Date(item!.times[0]!).getDate()).toBe(3);
    expect(item!.texts["2026-12-04"]).toBe("Overdue by 1 day");
    const done = [{ id: "c", task_id: "a", completed_on: "2026-12-01", created_at: "" }];
    expect(activeSticky([task({})], done)).toHaveLength(0);
  });
});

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
