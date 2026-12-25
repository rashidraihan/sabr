import { describe, expect, it } from "vitest";
import { isOnDay } from "@/lib/stats";

const task = {
  kind: "task",
  archived: false,
  due_date: null,
  created_at: "2026-12-01T09:00:00Z",
  finished_at: null,
} as never;

describe("Today's Completed list starts fresh each day", () => {
  it("a task completed yesterday does not appear on today", () => {
    expect(isOnDay(task, new Set(["2026-12-07"]), "2026-12-08", "2026-12-08")).toBe(false);
  });
  it("it still appears on the day it was completed (Calendar history)", () => {
    expect(isOnDay(task, new Set(["2026-12-07"]), "2026-12-07", "2026-12-08")).toBe(true);
  });
  it("a task completed today appears today", () => {
    expect(isOnDay(task, new Set(["2026-12-08"]), "2026-12-08", "2026-12-08")).toBe(true);
  });
});
