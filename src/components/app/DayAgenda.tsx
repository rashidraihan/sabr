import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { SwipeRow } from "@/components/app/SwipeList";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteLater, usePendingDeletes } from "@/lib/pending-delete";
import { Link } from "@tanstack/react-router";
import { QuickAdd } from "@/components/app/QuickAdd";
import { TaskRow } from "@/components/app/TaskRow";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { useCheckIn } from "@/hooks/use-check-in";
import {
  completionsQuery,
  tasksQuery,
  timeLogsQuery,
  useDeleteTask,
  useReorderTasks,
  type Task,
} from "@/lib/data";
import { completionRate, isOnDay } from "@/lib/stats";
import { cn } from "@/lib/utils";

const SWIPED = "sabr:swiped";
const hasSwiped = () => {
  try {
    return localStorage.getItem(SWIPED) === "1";
  } catch {
    return false;
  }
};

export function useDayItems(day: string, today: string) {
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const byTask = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const c of completions) {
      if (!m.has(c.task_id)) m.set(c.task_id, new Set());
      m.get(c.task_id)!.add(c.completed_on);
    }
    return m;
  }, [completions]);
  // Deleted items leave the list and the counts at once, while Undo is still offered.
  const hidden = usePendingDeletes();
  const items = tasks.filter(
    (t) => !hidden.has(t.id) && isOnDay(t, byTask.get(t.id) ?? new Set(), day, today),
  );
  const isDone = (t: Task) => byTask.get(t.id)?.has(day) ?? false;
  const done = items.filter(isDone).length;
  return {
    items,
    isDone,
    done,
    total: items.length,
    pct: completionRate(done, items.length),
    byTask,
  };
}

export function DayAgenda({ day, today }: { day: string; today: string }) {
  const { data: logs } = useSuspenseQuery(timeLogsQuery);
  const checkIn = useCheckIn();
  const [filter, setFilter] = useState<CategoryId | "all">("all");
  const [showDone, setShowDone] = useState(day !== today);
  const { items, isDone } = useDayItems(day, today);
  const locked = day > today;
  const remove = useDeleteTask();
  const reorder = useReorderTasks();
  const [learned, setLearned] = useState(hasSwiped);
  const learn = () => {
    setLearned(true);
    try {
      localStorage.setItem(SWIPED, "1");
    } catch {
      /* the hint just shows again */
    }
  };
  const [confirm, setConfirm] = useState<Task | null>(null);

  const drop = (t: Task) => {
    const undo = deleteLater(t.id, () => remove.mutate(t.id));
    toast(`Deleted “${t.title}”`, { duration: 5000, action: { label: "Undo", onClick: undo } });
  };

  const seconds = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of logs)
      if (l.logged_on === day) m.set(l.task_id, (m.get(l.task_id) ?? 0) + l.duration_seconds);
    return m;
  }, [logs, day]);

  const visible = items.filter((t) => filter === "all" || t.category === filter);
  const habits = visible.filter((t) => t.kind === "habit");
  const openTasks = visible.filter((t) => t.kind === "task" && !isDone(t));
  const doneTasks = visible.filter((t) => t.kind === "task" && isDone(t));

  const row = (t: Task) => (
    <SwipeRow
      key={t.id}
      id={t.id}
      done={isDone(t)}
      canToggle={!locked}
      onToggle={() => {
        learn();
        checkIn(t.id, day, !isDone(t));
      }}
      slideAway={t.kind === "task"}
      onDelete={() => {
        learn();
        if (t.kind === "habit") setConfirm(t);
        else drop(t);
      }}
      onReorder={(ids) => reorder.mutate(ids)}
    >
      <TaskRow
        task={t}
        today={today}
        locked={locked}
        done={isDone(t)}
        seconds={seconds.get(t.id) ?? 0}
        onToggle={(done) => checkIn(t.id, day, done)}
      />
    </SwipeRow>
  );

  return (
    <div className="space-y-4">
      <QuickAdd defaultCategory={filter} day={day} today={today} />

      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {[{ id: "all" as const, label: "All", dot: "" }, ...CATEGORIES].map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === c.id
                ? "border-foreground/20 bg-foreground text-background"
                : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {c.id !== "all" && <span className={cn("size-1.5 rounded-full", c.dot)} />}
            {c.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">
            {day < today
              ? "Nothing recorded this day."
              : day > today
                ? "Nothing planned yet."
                : "A blank page."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {day < today
              ? "Habits you add from now on will show up on each day."
              : "Add a task above, or start a habit on the Habits tab."}
          </p>
          {day >= today && (
            <Link
              to="/habits"
              className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
            >
              Go to Habits
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {locked && (
            <p className="px-1 text-xs text-muted-foreground">
              Planned items — you can check them off on the day.
            </p>
          )}
          {!learned && visible.length > 0 && (
            <p className="px-1 text-xs font-medium text-muted-foreground">
              Swipe right: done. Swipe left: delete. Hold: move.
            </p>
          )}
          {openTasks.length > 0 && (
            <List
              title={day > today ? "Planned tasks" : "Tasks"}
              count={String(openTasks.length)}
              nudge={!learned}
            >
              {openTasks.map(row)}
            </List>
          )}
          {habits.length > 0 && (
            <List
              title="Habits"
              count={`${habits.filter(isDone).length}/${habits.length}`}
              nudge={!learned && openTasks.length === 0}
            >
              {habits.map(row)}
            </List>
          )}
          {doneTasks.length > 0 && (
            <div>
              <button
                onClick={() => setShowDone((s) => !s)}
                className="flex items-center gap-1.5 px-1 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <ChevronDown
                  className={cn("size-4 transition-transform", !showDone && "-rotate-90")}
                />{" "}
                Completed ({doneTasks.length})
              </button>
              {showDone && (
                <ul className="mt-2 divide-y overflow-hidden rounded-2xl border bg-card">
                  {doneTasks.map(row)}
                </ul>
              )}
            </div>
          )}
          {visible.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nothing in this category.
            </p>
          )}
        </div>
      )}
      <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{confirm?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Its history goes with it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirm && drop(confirm)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function List({
  title,
  count,
  nudge,
  children,
}: {
  title: string;
  count: string;
  nudge: boolean;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-medium text-muted-foreground">
        {title} <span className="font-mono text-xs tabular">{count}</span>
      </h2>
      <ul className={cn("divide-y overflow-hidden rounded-2xl border bg-card", nudge && "nudge")}>
        {children}
      </ul>
    </section>
  );
}
