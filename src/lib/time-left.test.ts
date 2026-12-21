import { describe, expect, it } from "vitest";
import { formatLeft, timeLeft, timeLeftMs } from "./time-left";

const H = 3_600_000;
const D = 24 * H;

describe("time left", () => {
  it("picks the unit that reads best", () => {
    expect(formatLeft(42 * 60_000)).toBe("42m");
    expect(formatLeft(7 * H + 26 * 60_000)).toBe("7h 26m");
    expect(formatLeft(D + 7 * H)).toBe("1d 7h");
    expect(formatLeft(11 * D + 7 * H)).toBe("11d 7h");
    expect(formatLeft(12 * D)).toBe("12d");
    expect(formatLeft(3 * H)).toBe("3h");
  });

  it("never shows zero or negative time", () => {
    expect(formatLeft(0)).toBe("1m");
    expect(formatLeft(-5)).toBe("1m");
  });

  it("agrees with the percentages", () => {
    // 18:34 on 19 Dec 2026: 5h 26m of the day are left, which is 22%.
    const now = new Date(2026, 11, 19, 18, 34);
    expect(timeLeft(now).day).toBe(22);
    expect(formatLeft(timeLeftMs(now).day)).toBe("5h 26m");
    // The 20th to the 31st is 12 whole days, plus the rest of today.
    expect(formatLeft(timeLeftMs(now).month)).toBe("12d 5h");
  });

  it("counts the week from the chosen first day", () => {
    const saturday = new Date(2026, 11, 19, 12, 0); // a Saturday
    expect(formatLeft(timeLeftMs(saturday, 1).week)).toBe("1d 12h"); // Monday-first
    expect(formatLeft(timeLeftMs(saturday, 6).week)).toBe("6d 12h"); // Saturday-first
  });
});
