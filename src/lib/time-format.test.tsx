import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TimeGrid } from "@/components/app/Pickers";
import {
  effectiveTimeFormat,
  formatClock,
  setTimeFormat,
  timeOpts,
  uses24Hour,
} from "./time-format";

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

describe("minute ruler", () => {
  it("shows the chosen time and a slider for the minutes", () => {
    setTimeFormat("24");
    render(<TimeGrid value="09:37" onChange={() => {}} />);
    expect(screen.getByText("09:37")).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Minutes" }).getAttribute("aria-valuenow")).toBe(
      "37",
    );
  });

  it("jumps to :00, :15, :30 and :45 with the quick buttons", () => {
    setTimeFormat("24");
    const seen: string[] = [];
    render(<TimeGrid value="09:37" onChange={(v) => seen.push(v)} />);
    fireEvent.click(screen.getByRole("button", { name: ":15" }));
    fireEvent.click(screen.getByRole("button", { name: ":45" }));
    expect(seen).toEqual(["09:15", "09:45"]);
  });

  it("moves one minute with the arrow keys and stays within 0 to 59", () => {
    setTimeFormat("24");
    const seen: string[] = [];
    const { rerender } = render(<TimeGrid value="09:59" onChange={(v) => seen.push(v)} />);
    const slider = screen.getByRole("slider", { name: "Minutes" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(seen).toEqual(["09:59", "09:58"]);
    rerender(<TimeGrid value="09:00" onChange={(v) => seen.push(v)} />);
    fireEvent.keyDown(screen.getByRole("slider", { name: "Minutes" }), { key: "ArrowLeft" });
    expect(seen.at(-1)).toBe("09:00");
  });

  it("keeps the hour when the minute changes, on a 12-hour clock too", () => {
    setTimeFormat("12");
    const seen: string[] = [];
    render(<TimeGrid value="20:05" onChange={(v) => seen.push(v)} />);
    expect(screen.getByText(/8:05\s?PM/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: ":30" }));
    expect(seen).toEqual(["20:30"]);
  });
});

describe("clock choice in Profile", () => {
  it("falls back to the phone's own style until one is chosen", () => {
    expect(["12", "24"]).toContain(effectiveTimeFormat(undefined));
    expect(effectiveTimeFormat("auto")).toBe(effectiveTimeFormat(undefined));
    expect(effectiveTimeFormat("24")).toBe("24");
    expect(effectiveTimeFormat("12")).toBe("12");
  });
});
