import { describe, expect, it } from "vitest";
import { tomorrowMorning } from "./reminders";
import { currentTime } from "@/components/app/Pickers";

describe("reminder quick picks and defaults", () => {
  it("Tomorrow means 7:00 the next morning, even late at night or at month end", () => {
    const late = tomorrowMorning(new Date(2026, 11, 21, 23, 50));
    expect([
      late.getFullYear(),
      late.getMonth(),
      late.getDate(),
      late.getHours(),
      late.getMinutes(),
    ]).toEqual([2026, 11, 22, 7, 0]);
    const monthEnd = tomorrowMorning(new Date(2026, 11, 31, 9, 15));
    expect([
      monthEnd.getFullYear(),
      monthEnd.getMonth(),
      monthEnd.getDate(),
      monthEnd.getHours(),
    ]).toEqual([2027, 0, 1, 7]);
  });

  it("the picker starts at the current time, to the minute", () => {
    expect(currentTime(new Date(2026, 11, 21, 19, 33, 48))).toBe("19:33");
    expect(currentTime(new Date(2026, 11, 21, 7, 5))).toBe("07:05");
    expect(currentTime(new Date(2026, 11, 21, 0, 0))).toBe("00:00");
  });
});
