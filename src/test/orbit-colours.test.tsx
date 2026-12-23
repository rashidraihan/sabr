import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TimeLeft } from "@/components/app/TimeLeft";

const css = readFileSync("src/styles.css", "utf8");
const block = (selector: string) => {
  const start = css.lastIndexOf(selector + " {");
  return css.slice(start, css.indexOf("}", start));
};
const values = (b: string) =>
  [...b.matchAll(/--orbit-(day|week|month|year): ([^;]+);/g)].map((m) => m[2]);

describe("Orbit colours", () => {
  it("gives day, week, month and year four different colours in light and dark mode", () => {
    for (const selector of [":root", ".dark"]) {
      const v = values(block(selector));
      expect(v).toHaveLength(4);
      expect(new Set(v).size).toBe(4);
    }
  });

  it("week is the lime colour", () => {
    expect(block(":root")).toContain("--orbit-week: oklch(0.68 0.17 125)");
    expect(block(".dark")).toContain("--orbit-week: oklch(0.85 0.17 125)");
  });

  it("draws each ring in its own colour", () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <TimeLeft />
      </QueryClientProvider>,
    );
    const used = ["Day", "Week", "Month", "Year"].map(
      (k) =>
        (container.querySelector(`[data-orbit-ring="${k}"]`) as SVGElement | null)?.style.stroke,
    );
    expect(used).toEqual([
      "var(--orbit-day)",
      "var(--orbit-week)",
      "var(--orbit-month)",
      "var(--orbit-year)",
    ]);
  });
});
