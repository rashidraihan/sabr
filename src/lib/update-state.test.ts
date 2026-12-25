import { describe, expect, it } from "vitest";
import { parseSavedUpdate } from "./update-state";

const saved = (build: number) =>
  JSON.stringify({
    build,
    version: `1.0.${build}`,
    url: "https://github.com/rashidraihan/sabr/x.apk",
  });

describe("saved update", () => {
  it("shows an update that is newer than this build", () => {
    expect(parseSavedUpdate(saved(12), 10)?.version).toBe("1.0.12");
  });

  it("clears itself once this build has caught up", () => {
    expect(parseSavedUpdate(saved(12), 12)).toBeNull();
    expect(parseSavedUpdate(saved(12), 13)).toBeNull();
  });

  it("ignores empty or damaged data", () => {
    expect(parseSavedUpdate(null, 1)).toBeNull();
    expect(parseSavedUpdate("{oops", 1)).toBeNull();
    expect(parseSavedUpdate(JSON.stringify({ build: "9" }), 1)).toBeNull();
  });
});
