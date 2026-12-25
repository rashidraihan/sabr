import { describe, expect, it } from "vitest";
import { overBudget } from "./audio-budget";
import { openBackup } from "./backup";
import { habitStrength, strengthChange } from "./habits";
import { PROOF_SECONDS } from "./proof";
import { bucketHours, buildHeatGrid, mostActive, rangeBounds, weekdayLabels } from "./stats";

describe("start of the week", () => {
  // 2026-11-25 is a Wednesday.
  it("Saturday start", () => {
    expect(rangeBounds("week", "2026-11-25", 6)).toEqual({
      start: "2026-11-21",
      end: "2026-11-27",
    });
    expect(weekdayLabels(6)[0]).toBe("Sat");
  });
  it("Sunday start", () => {
    expect(rangeBounds("week", "2026-11-25", 0)).toEqual({
      start: "2026-11-22",
      end: "2026-11-28",
    });
  });
  it("Monday start", () => {
    expect(rangeBounds("week", "2026-11-25", 1)).toEqual({
      start: "2026-11-23",
      end: "2026-11-29",
    });
  });
  it("week chart starts on the chosen day", () => {
    expect(bucketHours("week", "2026-11-25", [], 6)[0]?.label).toBe("Sat");
  });
});

describe("habit strength change", () => {
  const start = "2026-11-01";
  it("goes up after a check-in", () => {
    const done = new Set(["2026-11-01", "2026-11-02"]);
    expect(strengthChange(done, start, "2026-11-02")).toBeGreaterThan(0);
  });
  it("goes down after a missed day", () => {
    const done = new Set(["2026-11-01", "2026-11-02"]);
    // Nov 3 missed, today Nov 4 not checked yet.
    const change = strengthChange(done, start, "2026-11-04");
    expect(change).toBeLessThan(0);
    expect(habitStrength(done, start, "2026-11-04")).toBeLessThan(
      habitStrength(done, start, "2026-11-02"),
    );
  });
});

describe("habit proof", () => {
  it("is exactly one minute", () => expect(PROOF_SECONDS).toBe(60));
});

describe("recording size cap", () => {
  it("drops the oldest audio until the total fits", () => {
    const clips = [
      { key: "new", size: 40, created_at: "2026-03-01" },
      { key: "old", size: 40, created_at: "2026-01-01" },
      { key: "mid", size: 40, created_at: "2026-02-01" },
    ];
    expect(overBudget(clips, 100)).toEqual(["old"]);
    expect(overBudget(clips, 200)).toEqual([]);
  });
});

describe("streak board", () => {
  it("covers a full calendar year", () => {
    const grid = buildHeatGrid("2025-12-31", new Map(), { start: "2025-01-01", weekStart: 1 });
    const days = grid.flat().filter((c) => c.inRange);
    expect(days).toHaveLength(365);
    expect(days[0]?.day).toBe("2025-01-01");
  });
  it("finds the most active periods", () => {
    const counts = new Map([
      ["2025-03-03", 2],
      ["2025-03-04", 5],
      ["2026-01-10", 3],
    ]);
    const p = mostActive(counts, 1);
    expect(p.day?.count).toBe(5);
    expect(p.week?.count).toBe(7);
    expect(p.month?.count).toBe(7);
    expect(p.year).toEqual({ label: "2025", count: 7 });
  });
});

describe("backup files", () => {
  const data = {
    version: 1 as const,
    profile: { display_name: "Nahiar", last_backup_at: null, week_start: 1 as const },
    tasks: [],
    completions: [],
    time_logs: [],
    voice_notes: [],
  };
  const file = (app: string) =>
    JSON.stringify({ app, version: 1, exported_at: "2026-01-01", data, audio: {} });

  it("opens a file saved under the old app name", async () => {
    const b = await openBackup(file("daymark"));
    expect(b.data.profile.display_name).toBe("Nahiar");
  });
  it("rejects a file that isn't a backup", async () => {
    await expect(openBackup(file("notes"))).rejects.toThrow("isn't a Sabr backup");
  });
});
