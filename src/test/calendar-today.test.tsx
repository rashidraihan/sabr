import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Calendar } from "@/components/ui/calendar";

describe("calendar: today's date", () => {
  it("doesn't leave a square behind the rounded highlight when today is selected", () => {
    const today = new Date();
    const { container } = render(<Calendar mode="single" selected={today} month={today} />);
    const cell = container.querySelector('td[data-today="true"]');
    expect(cell).toBeTruthy();
    const cls = cell?.className ?? "";
    expect(cls).not.toContain("rounded-none");
    expect(cls).toContain("data-[selected=true]:bg-transparent");
  });
});
