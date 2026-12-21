import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setSectionOverride, useSectionOverride } from "./section-theme";

function Probe() {
  return <div>section: {useSectionOverride() ?? "none"}</div>;
}

describe("section override", () => {
  it("lets a page pick its colour and clears it afterwards", () => {
    render(<Probe />);
    expect(screen.getByText("section: none")).toBeTruthy();
    act(() => setSectionOverride("habits"));
    expect(screen.getByText("section: habits")).toBeTruthy();
    act(() => setSectionOverride(null));
    expect(screen.getByText("section: none")).toBeTruthy();
  });
});
