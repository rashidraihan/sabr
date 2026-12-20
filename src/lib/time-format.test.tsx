import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TimeGrid } from "@/components/app/Pickers";
import { formatClock, setTimeFormat, timeOpts, uses24Hour } from "./time-format";

const at = (h: number, m: number) => new Date(2026, 11, 19, h, m);

afterEach(() => setTimeFormat("auto"));

describe("12/24-hour clock", () => {
  it("shows a 12-hour clock when chosen", () => {
    setTimeFormat("12");
    expect(uses24Hour()).toBe(false);
    expect(formatClock(at(20, 5))).toMatch(/8:05\s?PM/i);
  });

  it("shows a 24-hour clock when chosen", () => {
    setTimeFormat("24");
    expect(uses24Hour()).toBe(true);
    expect(formatClock(at(20, 5))).toBe("20:05");
    expect(formatClock(at(0, 30))).toMatch(/^0?0:30$/);
  });

  it("leaves the phone's own choice alone on Auto", () => {
    setTimeFormat("auto");
    expect(timeOpts()).toEqual({});
  });

  it("gives the time picker 24 hours and no AM/PM on a 24-hour clock", () => {
    setTimeFormat("24");
    render(<TimeGrid value="20:05" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "23" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "00" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "PM" })).toBeNull();
  });

  it("keeps AM/PM in the picker on a 12-hour clock", () => {
    setTimeFormat("12");
    render(<TimeGrid value="20:05" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "PM" })).toBeTruthy();
  });
});
