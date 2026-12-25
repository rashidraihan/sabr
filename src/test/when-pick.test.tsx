import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WhenPick } from "@/components/app/WhenPick";
import { toDayKey } from "@/lib/stats";
import { setTimeFormat } from "@/lib/time-format";

vi.mock("@/lib/notify", () => ({
  getPermission: async () => "granted",
  enableNotifications: async () => "granted",
}));

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDayKey(d);
};
type T = {
  due_date: string | null;
  due_time: string | null;
  reminder_at: string | null;
  remind_before: number[];
};
const blank: T = { due_date: null, due_time: null, reminder_at: null, remind_before: [] };

function setup(task: T = blank, late = false) {
  const onSave = vi.fn();
  const onClear = vi.fn();
  render(<WhenPick task={task} late={late} onSave={onSave} onClear={onClear} />);
  return { onSave, onClear };
}
// The chip is the first button; its text changes with the date.
const open = () => fireEvent.click(screen.getAllByRole("button")[0]!);

afterEach(() => setTimeFormat("auto"));

describe("the date and time chip", () => {
  it("starts as 'Set date' and opens a small pop-up", () => {
    setup();
    open();
    expect(screen.getByRole("button", { name: "Add time" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
    expect(screen.queryByRole("slider")).toBeNull(); // the rulers only appear in the time step
  });

  it("saves a date without a time: no reminder, no alert", () => {
    const { onSave } = setup();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tomorrow" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const patch = onSave.mock.calls[0]![0];
    expect(patch).toMatchObject({ due_date: inDays(1), due_time: null, reminder_at: null });
  });

  it("adds a time with two rulers and the shortcuts (no 'Now')", () => {
    setTimeFormat("24");
    const { onSave } = setup();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Add time" }));
    expect(screen.getByRole("slider", { name: "Hour" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Minutes" })).toBeTruthy();
    for (const name of ["In 15 min", "In 30 min", "In 1 hour", "Tomorrow 07:00"])
      expect(screen.getByRole("button", { name })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Now" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tomorrow 07:00" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const patch = onSave.mock.calls[0]![0];
    expect(patch).toMatchObject({ due_date: inDays(1), due_time: "07:00" });
    const at = new Date(patch.reminder_at);
    expect([at.getHours(), at.getMinutes()]).toEqual([7, 0]);
  });

  it("'No time' goes back to a date-only task", () => {
    const { onSave } = setup();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Add time" }));
    fireEvent.click(screen.getByRole("button", { name: "No time" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave.mock.calls[0]![0]).toMatchObject({ due_time: null, reminder_at: null });
  });

  it("moves one minute with the arrow keys on the minute ruler", () => {
    setTimeFormat("24");
    const { onSave } = setup();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Add time" }));
    fireEvent.click(screen.getByRole("button", { name: "In 30 min" }));
    const before = onSaveTime(onSave);
    expect(before).toBeNull();
    const minutes = screen.getByRole("slider", { name: "Minutes" });
    const start = Number(minutes.getAttribute("aria-valuenow"));
    fireEvent.keyDown(minutes, { key: "ArrowRight" });
    expect(
      Number(screen.getByRole("slider", { name: "Minutes" }).getAttribute("aria-valuenow")),
    ).toBe((start + 1) % 60 === 0 ? 59 : Math.min(59, start + 1));
  });

  it("a saved date can be cleared", () => {
    const { onClear } = setup({ ...blank, due_date: inDays(3) });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onClear).toHaveBeenCalled();
  });

  it("turns red when the date has passed", () => {
    setup({ ...blank, due_date: inDays(-3) }, true);
    const chip = screen.getAllByRole("button")[0]!;
    expect(chip.textContent).toMatch(/^Missed/);
    expect(chip.className).toContain("text-destructive");
  });
});

function onSaveTime(onSave: ReturnType<typeof vi.fn>) {
  return onSave.mock.calls.length ? onSave.mock.calls[0]![0] : null;
}

describe("Remind me earlier, inside the same pop-up", () => {
  const farTask = { ...blank, due_date: inDays(30) };

  it("is collapsed until you open it, and starts with no reminders", () => {
    setup(farTask);
    open();
    expect(
      screen.getByRole("button", { name: /remind me earlier/i }).getAttribute("aria-expanded"),
    ).toBe("false");
    expect(screen.queryByText("Reminder 1")).toBeNull();
  });

  it("allows up to three reminders, picked from suggestions", () => {
    const { onSave } = setup(farTask);
    open();
    fireEvent.click(screen.getByRole("button", { name: /remind me earlier/i }));
    fireEvent.click(screen.getByRole("button", { name: /add reminder 1/i }));
    fireEvent.click(screen.getByRole("button", { name: /add reminder 2/i }));
    fireEvent.click(screen.getByRole("button", { name: /add reminder 3/i }));
    expect(screen.getByText("Reminder 3")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /add reminder 4/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const patch = onSave.mock.calls[0]![0];
    expect(patch.remind_before).toHaveLength(3);
    expect(new Set(patch.remind_before).size).toBe(3);
  });

  it("can change a reminder's choice and remove one", () => {
    const { onSave } = setup(farTask);
    open();
    fireEvent.click(screen.getByRole("button", { name: /remind me earlier/i }));
    fireEvent.click(screen.getByRole("button", { name: /add reminder 1/i }));
    fireEvent.click(screen.getByRole("button", { name: "2 weeks" }));
    fireEvent.click(screen.getByRole("button", { name: /add reminder 2/i }));
    fireEvent.click(screen.getByRole("button", { name: /remove reminder 2/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave.mock.calls[0]![0].remind_before).toEqual([336]);
  });

  it("says so when the due date is too close", () => {
    setup({ ...blank, due_date: inDays(1) });
    open();
    fireEvent.click(screen.getByRole("button", { name: /remind me earlier/i }));
    expect(screen.getByText(/too close for earlier reminders/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /add reminder/i })).toBeNull();
  });

  it("keeps reminders set before this change, even unusual ones", () => {
    const { onSave } = setup({ ...farTask, remind_before: [24 * 17, 24 * 3] });
    open();
    expect(screen.getByRole("button", { name: /remind me earlier/i }).textContent).toContain(
      "2 on",
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave.mock.calls[0]![0].remind_before).toEqual([24 * 17, 24 * 3]);
  });
});
