import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8");
const toastCss = css.slice(css.indexOf("/* ---------- Pop-up messages"));

describe("pop-up message styling", () => {
  it("draws the exact logo as a background, not as a ::before/::after that the library stretches", () => {
    expect(toastCss).toContain("/icons/toast-icon.png");
    expect(toastCss).not.toMatch(/\[data-sonner-toast\][^{]*::?(before|after)/);
  });

  it("follows the app's light and dark colours", () => {
    expect(toastCss).toContain("--normal-bg: var(--popover)");
  });
});
