import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskRow } from "@/components/app/TaskRow";
import type { Task } from "@/lib/data";
import { setTimeFormat } from "@/lib/time-format";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <a className={className}>{children}</a>
  ),
}));

const task = (over: Partial<Task>): Task =>
  ({
    id: "t1",
    kind: "task",
    title: "Submit the report",
    category: "work",
    due_date: null,
    due_time: null,
    reminder_at: null,
    reminder_sent: false,
    remind_before: [],
    reminders_fired: [],
    daily_time: null,
    goal_days: 21,
    created_at: "2026-12-01T00:00:00.000Z",
    ...over,
  }) as Task;

const show = (t: Task, done = false) =>
  render(
    <TaskRow
      task={t}
      done={done}
      seconds={0}
      today="2026-12-24"
      locked={false}
      onToggle={() => {}}
    />,
  );

describe("a task box on the Today page", () => {
  it("turns red with a Missed pill, and shows the time, when its date has passed", () => {
    setTimeFormat("24");
    const { container } = show(task({ due_date: "2026-12-21", due_time: "08:00" }));
    expect(container.textContent).toMatch(/Missed · .*21.* · 08:00/);
    expect(container.innerHTML).toContain("bg-destructive/[0.07]");
    expect(container.innerHTML).toContain("bg-destructive px-2");
    setTimeFormat("auto");
  });

  it("is red for a missed date with no time as well", () => {
    const { container } = show(task({ due_date: "2026-12-21" }));
    expect(container.textContent).toMatch(/Missed/);
    expect(container.innerHTML).toContain("bg-destructive/[0.07]");
  });

  it("stays calm when it is due today, and shows the time", () => {
    setTimeFormat("24");
    const { container } = show(task({ due_date: "2026-12-24", due_time: "19:33" }));
    expect(container.textContent).toContain("Today · 19:33");
    expect(container.textContent).not.toMatch(/Missed/);
    expect(container.innerHTML).not.toContain("bg-destructive/[0.07]");
    setTimeFormat("auto");
  });

  it("is not red once the task is done", () => {
    const { container } = show(task({ due_date: "2026-12-21" }), true);
    expect(container.textContent).not.toMatch(/Missed/);
    expect(container.innerHTML).not.toContain("bg-destructive/[0.07]");
  });
});
