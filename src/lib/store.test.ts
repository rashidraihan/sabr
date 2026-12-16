import { describe, expect, it } from "vitest";
import { emptyDB, mergeDB, normalizeDB } from "./store";

const task = (id: string, title: string) => ({
  id,
  title,
  notes: "",
  category: "work",
  kind: "task" as const,
  due_date: null,
  reminder_at: null,
  reminder_sent: false,
  remind_before: [],
  reminders_fired: [],
  alarm: false,
  daily_time: null,
  daily_fired_on: null,
  goal_days: 21,
  finished_at: null,
  archived: false,
  created_at: "2026-11-01T00:00:00Z",
});

describe("backup restore", () => {
  it("keeps items from both sides and lets the backup win for the same item", () => {
    const current = { ...emptyDB(), tasks: [task("a", "Old"), task("b", "Keep")] };
    const incoming = { ...emptyDB(), tasks: [task("a", "New"), task("c", "Added")] };
    const merged = mergeDB(current, incoming);
    expect(merged.tasks.map((t) => t.title).sort()).toEqual(["Added", "Keep", "New"]);
  });
  it("never double-counts a check-in for the same item and day", () => {
    const c = { task_id: "a", completed_on: "2026-11-20", created_at: "" };
    const merged = mergeDB(
      { ...emptyDB(), completions: [{ ...c, id: "1" }] },
      { ...emptyDB(), completions: [{ ...c, id: "2" }] },
    );
    expect(merged.completions).toHaveLength(1);
  });
  it("rejects garbage instead of crashing", () => {
    expect(normalizeDB("nope").tasks).toEqual([]);
    expect(normalizeDB({ tasks: [{ nope: 1 }, task("a", "Ok")] }).tasks).toHaveLength(1);
  });
});
