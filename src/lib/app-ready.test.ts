import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetAppReady, setAppReady, whenAppReady } from "./app-ready";

beforeEach(() => {
  vi.useFakeTimers();
  resetAppReady();
});
afterEach(() => {
  vi.useRealTimers();
  resetAppReady();
});

describe("messages during the opening screen", () => {
  it("waits while the opening screen shows, then appears one after another", () => {
    const seen: string[] = [];
    whenAppReady(() => seen.push("reminder"));
    whenAppReady(() => seen.push("update"));
    vi.advanceTimersByTime(5000);
    expect(seen).toEqual([]); // still on the opening screen

    setAppReady(true);
    vi.advanceTimersByTime(499);
    expect(seen).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual(["reminder"]);
    vi.advanceTimersByTime(450);
    expect(seen).toEqual(["reminder", "update"]);
  });

  it("shows messages straight away once the app is ready", () => {
    setAppReady(true);
    const seen: string[] = [];
    whenAppReady(() => seen.push("now"));
    expect(seen).toEqual(["now"]);
  });
});
