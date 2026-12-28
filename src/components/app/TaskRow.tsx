import { formatClock, timeOpts } from "@/lib/time-format";
import { Link } from "@tanstack/react-router";
import { Bell, ChevronRight, Clock, Repeat } from "lucide-react";
import { categoryOf } from "@/lib/categories";
import type { Task } from "@/lib/data";
import { missedDays, nextReminder } from "@/lib/reminders";
import { formatDuration, fromDayKey } from "@/lib/stats";
import { cn } from "@/lib/utils";

export function TaskRow({
  task,
  done,
  seconds,
  today,
  locked,
  onToggle,
}: {
  task: Task;
  done: boolean;
  seconds: number;
  today: string;
  locked: boolean;
  onToggle: (done: boolean) => void;
}) {
  const cat = categoryOf(task.category);
  const late = task.kind === "task" && !done ? missedDays(task.due_date, today) : 0;
  // The task's time of day, when it has one: "Today · 19:33".
  const timeSuffix = task.due_time
    ? ` · ${formatClock(new Date(2000, 0, 1, ...(task.due_time.split(":").map(Number) as [number, number])))}`
    : "";
  const reminder = done ? null : nextReminder(task, new Date());
  return (
    <div
      className={cn(
        "group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50",
        late > 0 && "bg-destructive/[0.07] shadow-[inset_3px_0_0_var(--destructive)]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        disabled={locked}
        title={locked ? "You can check this off on the day" : undefined}
        aria-label={done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
        onClick={() => onToggle(!done)}
        className={cn(
          "grid size-[22px] shrink-0 place-items-center border-2 transition-all disabled:cursor-not-allowed disabled:opacity-40",
          task.kind === "habit" ? "rounded-md" : "rounded-full",
          done
            ? "border-primary bg-primary text-primary-foreground"
            : "border-muted-foreground/40 hover:border-primary",
        )}
      >
        {done && (
          <svg
            viewBox="0 0 24 24"
            className="size-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path className="check-draw" pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </button>
      <Link
        to="/tasks/$taskId"
        params={{ taskId: task.id }}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              "truncate text-[15px]",
              done && "text-muted-foreground line-through decoration-muted-foreground/50",
            )}
          >
            {task.title}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full", cat.dot)} />
              {cat.label}
            </span>
            {task.kind === "habit" && (
              <span className="inline-flex items-center gap-1">
                <Repeat className="size-3" />
                {task.goal_days}-day goal
              </span>
            )}
            {late > 0 && task.due_date && (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-destructive-foreground">
                <span className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-destructive-foreground/80" />
                  <span className="relative size-1.5 rounded-full bg-destructive-foreground" />
                </span>
                Missed ·{" "}
                {fromDayKey(task.due_date).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
                {timeSuffix}
              </span>
            )}
            {task.due_date && task.kind === "task" && late === 0 && (
              <span>
                {task.due_date === today
                  ? "Today"
                  : fromDayKey(task.due_date).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                {timeSuffix}
              </span>
            )}
            {seconds > 0 && (
              <span className="inline-flex items-center gap-1 font-mono tabular">
                <Clock className="size-3" />
                {formatDuration(seconds)}
              </span>
            )}
            {reminder && (
              <span className="inline-flex items-center gap-1">
                <Bell className="size-3" />
                {reminder.toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  ...timeOpts(),
                })}
              </span>
            )}
          </div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
