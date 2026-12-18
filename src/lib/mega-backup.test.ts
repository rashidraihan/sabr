import { describe, expect, it } from "vitest";
import { newestBackup } from "./cloud/mega";

type N = { name: string | null; directory: boolean; timestamp?: number; parent?: N };
const file = (name: string | null, timestamp: number, parent?: N): N => ({
  name,
  directory: false,
  timestamp,
  ...(parent ? { parent } : {}),
});

describe("newestBackup", () => {
  it("finds a backup even when it isn't attached to any folder", () => {
    const orphan = file("sabr-backup-2026-12-18-1535.json", 100); // no parent: the library missed the link
    expect(newestBackup([file("notes.txt", 500), orphan])).toBe(orphan);
  });

  it("picks the newest and understands the older app names", () => {
    const old = file("daymark-backup-2026-01-01-0900.json", 10);
    const mid = file("sabrmark-backup-2026-06-01-0900.json", 50);
    const latest = file("sabr-backup-2026-12-18-1535.json", 90);
    expect(newestBackup([old, latest, mid])).toBe(latest);
  });

  it("ignores folders, other files, undecryptable names and the rubbish bin", () => {
    const trash: N = { name: "Rubbish Bin", directory: true };
    const trashed = file("sabr-backup-2026-12-18-1600.json", 999, trash);
    const kept = file("sabr-backup-2026-12-17-1000.json", 5);
    const nodes = [trashed, kept, file(null, 800), { name: "sabr-backup-x.json", directory: true }];
    expect(newestBackup(nodes, trash)).toBe(kept);
  });

  it("returns undefined when there is nothing to restore", () => {
    expect(newestBackup([file("holiday.json", 1)])).toBeUndefined();
  });
});
