import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { applyThemePref, readThemePref } from "./theme";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("theme switching", () => {
  it("switches on the first click and synchronizes header and settings", () => {
    render(
      <>
        <ThemeToggle compact />
        <ThemeToggle />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
  });

  it("toggles the actual dark system theme to light on the first click", () => {
    document.documentElement.classList.add("dark");
    render(<ThemeToggle compact />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(readThemePref()).toBe("light");
  });

  it("still changes the theme when saving the preference is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Blocked");
    });
    applyThemePref("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("freezes element transitions during the switch and restores them after", async () => {
    applyThemePref("dark");
    expect(document.documentElement.dataset["themeChanging"]).toBe("true");
    await new Promise((r) => setTimeout(r, 80));
    expect(document.documentElement.dataset["themeChanging"]).toBeUndefined();
  });

  it("changes the colours inside a view transition when the browser has one", async () => {
    let finish: () => void = () => {};
    const start = vi.fn((update: () => void) => {
      queueMicrotask(update);
      return { finished: new Promise<void>((r) => (finish = r)) };
    });
    (document as unknown as { startViewTransition: typeof start }).startViewTransition = start;
    try {
      applyThemePref("dark");
      expect(start).toHaveBeenCalledOnce();
      await Promise.resolve();
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.dataset["themeChanging"]).toBe("true");
      finish();
      await new Promise((r) => setTimeout(r, 80));
      expect(document.documentElement.dataset["themeChanging"]).toBeUndefined();
    } finally {
      delete (document as unknown as { startViewTransition?: unknown }).startViewTransition;
    }
  });
});
