import { describe, expect, it } from "vitest";
import { nameSizeClass, OPENING_ART, pickArt } from "./opening";

describe("opening screen", () => {
  it("only offers the cockpit and the ghost", () => {
    expect(OPENING_ART.map((a) => a.theme)).toEqual(["cockpit", "ghost"]);
  });

  it("never repeats the picture shown last time", () => {
    for (const r of [0, 0.5, 0.99]) {
      expect(pickArt("cockpit", () => r).theme).toBe("ghost");
      expect(pickArt("ghost", () => r).theme).toBe("cockpit");
    }
  });

  it("still picks something with no history or an unknown one", () => {
    expect(pickArt(null, () => 0).theme).toBe("cockpit");
    expect(pickArt("samurai", () => 0.99).theme).toBe("ghost");
  });

  it("steps the name size down as names get longer", () => {
    expect(nameSizeClass("Raihan")).toBe("text-lg");
    expect(nameSizeClass("Muhammad Abdur Rahman Chowdhury")).toBe("text-sm");
    expect(nameSizeClass("Muhammad Abdur Rahman")).toBe("text-base");
    expect(nameSizeClass("x".repeat(100))).toBe("text-sm");
  });
});
