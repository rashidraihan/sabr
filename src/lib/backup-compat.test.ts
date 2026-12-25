import { describe, expect, it } from "vitest";
import { openBackup } from "./backup";

// Backups made under the old app names must keep restoring after the rename to Sabr.
describe("backup markers", () => {
  for (const app of ["sabr", "sabrmark", "daymark"]) {
    it(`opens a backup marked "${app}"`, async () => {
      const file = JSON.stringify({
        app,
        version: 1,
        exported_at: "2026-01-01",
        data: {},
        audio: {},
      });
      await expect(openBackup(file)).resolves.toMatchObject({ app });
    });
  }
  it("rejects other files", async () => {
    await expect(openBackup(JSON.stringify({ app: "other", data: {} }))).rejects.toThrow(
      "isn't a Sabr backup",
    );
  });
});
