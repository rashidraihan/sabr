import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "@/components/app/Logo";

describe("header logo", () => {
  it("shows the swoosh mark in the page colour tile, with the name Sabr.", () => {
    const { container } = render(<Logo />);
    expect(container.textContent).toBe("Sabr.");
    const mark = screen.getByTestId("logo-mark");
    expect(mark.getAttribute("style")).toContain("/icons/logo-mark.png");
    // The tile keeps following the page colour. The mark is white in light mode on every page,
    // including Streaks (whose own text colour is dark), and takes the page's tone in dark mode.
    const tile = mark.parentElement?.className ?? "";
    expect(tile).toContain("bg-primary");
    expect(tile).toContain("text-white");
    expect(tile).toContain("dark:text-primary-foreground");
    expect(tile).not.toMatch(/(^|\s)text-primary-foreground/);
  });
});
