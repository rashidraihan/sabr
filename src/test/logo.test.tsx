import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "@/components/app/Logo";

describe("header logo", () => {
  it("shows the swoosh mark in the page colour tile, with the name Sabr.", () => {
    const { container } = render(<Logo />);
    expect(container.textContent).toBe("Sabr.");
    const mark = screen.getByTestId("logo-mark");
    expect(mark.getAttribute("style")).toContain("/icons/logo-mark.png");
    // The tile keeps following the page colour, and the mark takes the tile's text colour.
    expect(mark.parentElement?.className).toContain("bg-primary");
    expect(mark.parentElement?.className).toContain("text-primary-foreground");
  });
});
