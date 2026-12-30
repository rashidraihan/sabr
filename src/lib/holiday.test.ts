import { describe, expect, it } from "vitest";
import { pickAnnouncement, yearRecap } from "./announcements";
import { streakWarnings } from "./streak-warnings";

const done = (on: string) => ({ id: on, task_id: "a", completed_on: on, created_at: "" });

describe("streak warnings", () => {
  const now = new Date(2026, 11, 30, 10);

  it("warns today when the streak is alive and nothing is done", () => {
    const list = streakWarnings([], [done("2026-12-29")], now);
    expect(list.map((w) => w.at.getHours())).toEqual([20, 23]);
    expect(list[0]!.at.getDate()).toBe(30);
  });

  it("moves to tomorrow once today is covered, and stays quiet without a streak", () => {
    expect(streakWarnings([], [done("2026-12-30")], now)[0]!.at.getDate()).toBe(31);
    expect(streakWarnings([], [done("2026-12-20")], now)).toHaveLength(0);
  });
});

describe("messages", () => {
  it("shows only current, unseen, complete messages", () => {
    const list = [
      { id: "old", title: "t", message: "m", until: "2026-01-01" },
      { id: "new", title: "t", message: "m", link: { label: "x", url: "javascript:1" } },
    ];
    const got = pickAnnouncement(list, "2027-01-01", new Set());
    expect(got?.id).toBe("new");
    expect(got?.link).toBeUndefined();
    expect(pickAnnouncement(list, "2027-01-01", new Set(["new"]))).toBeNull();
  });

  it("sums up one year", () => {
    const r = yearRecap([], [done("2026-05-01"), done("2026-05-02"), done("2027-01-01")], 2026);
    expect(r).toEqual({ checkIns: 2, bestStreak: 2, topHabit: null });
  });
});
