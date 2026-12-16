import { describe, expect, it } from "vitest";
import { linkify } from "./linkify";
import { dailyDue, missedDays } from "./reminders";

describe("links in notes", () => {
  it("turns pasted http links into links, leaving the full stop outside", () => {
    expect(linkify("see https://a.com/x. ok")).toEqual([
      { text: "see " },
      { text: "https://a.com/x", href: "https://a.com/x" },
      { text: ". ok" },
    ]);
  });
});

describe("missed tasks", () => {
  it("counts days past the date, zero when not passed", () => {
    expect(missedDays("2026-12-05", "2026-12-07")).toBe(2);
    expect(missedDays("2026-12-07", "2026-12-07")).toBe(0);
    expect(missedDays(null, "2026-12-07")).toBe(0);
  });
});

describe("habit daily reminder", () => {
  const t = { daily_time: "08:30", daily_fired_on: null };
  const at = (h: number, m: number) => new Date(2026, 11, 7, h, m);
  it("goes off once the time is reached, once a day, not after check-in", () => {
    expect(dailyDue(t, "2026-12-07", at(8, 0), false)).toBe(false);
    expect(dailyDue(t, "2026-12-07", at(8, 31), false)).toBe(true);
    expect(dailyDue({ ...t, daily_fired_on: "2026-12-07" }, "2026-12-07", at(9, 0), false)).toBe(
      false,
    );
    expect(dailyDue(t, "2026-12-07", at(9, 0), true)).toBe(false);
  });
});
