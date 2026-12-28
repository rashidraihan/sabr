import { setSectionOverride } from "@/lib/section-theme";
import { timeOpts } from "@/lib/time-format";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Trash2, X } from "lucide-react";
import { NotesField } from "@/components/app/NotesField";
import { OptionPick } from "@/components/app/Pickers";
import { missedDays } from "@/lib/reminders";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FocusTimer } from "@/components/app/FocusTimer";
import { HabitCard } from "@/components/app/HabitCard";
import { ReminderCard } from "@/components/app/ReminderCard";
import { StickyToggle } from "@/components/app/StickyToggle";
import { WhenPick } from "@/components/app/WhenPick";
import { VoiceNotes } from "@/components/app/VoiceNotes";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCheckIn } from "@/hooks/use-check-in";
import { useToday } from "@/hooks/use-today";
import { CATEGORIES } from "@/lib/categories";
import {
  completionsQuery,
  tasksQuery,
  timeLogsQuery,
  useDeleteTask,
  useDeleteTimeLog,
  useUpdateTask,
} from "@/lib/data";
import { GOAL_PRESETS } from "@/lib/habits";
import { formatDuration } from "@/lib/stats";
import { cn } from "@/lib/utils";
import { CLEAR_WHEN } from "@/lib/when";

export const Route = createFileRoute("/_main/tasks/$taskId")({
  head: () => ({
    meta: [
      { title: "Task — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Task details, focus timer, voice notes and reminders." },
      { property: "og:title", content: "Task — Sabr" },
      {
        property: "og:description",
        content: "Task details, focus timer, voice notes and reminders.",
      },
    ],
  }),
  loader: async ({ context, params }) => {
    const [tasks] = await Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(completionsQuery),
      context.queryClient.ensureQueryData(timeLogsQuery),
    ]);
    if (!tasks.some((t) => t.id === params.taskId)) throw notFound();
  },
  notFoundComponent: () => (
    <div className="py-16 text-center">
      <p className="font-medium">This item doesn't exist anymore.</p>
      <Link to="/today" className="mt-3 inline-block text-sm text-primary">
        Back to Today
      </Link>
    </div>
  ),
  component: TaskDetail,
});

function TaskDetail() {
  const { taskId } = Route.useParams();
  const navigate = useNavigate();
  const today = useToday();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const { data: logs } = useSuspenseQuery(timeLogsQuery);
  const update = useUpdateTask();
  const del = useDeleteTask();
  const checkIn = useCheckIn();
  const delLog = useDeleteTimeLog();
  const task = tasks.find((t) => t.id === taskId);

  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setNotes(task.notes);
    }
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A habit's page uses the Habits colour everywhere, including pickers and menus.
  const habitPage = task?.kind === "habit";
  useEffect(() => {
    if (!habitPage) return;
    setSectionOverride("habits");
    return () => setSectionOverride(null);
  }, [habitPage]);

  if (!task) return null;

  const done = completions.some((c) => c.task_id === task.id && c.completed_on === today);
  const taskLogs = logs
    .filter((l) => l.task_id === task.id)
    .sort((a, b) => b.started_at.localeCompare(a.started_at));
  const totalSeconds = taskLogs.reduce((s, l) => s + l.duration_seconds, 0);
  const todaySeconds = taskLogs
    .filter((l) => l.logged_on === today)
    .reduce((s, l) => s + l.duration_seconds, 0);
  const days = new Set(completions.filter((c) => c.task_id === task.id).map((c) => c.completed_on));
  const checkIns = days.size;
  const isHabit = task.kind === "habit";
  const late = !isHabit && checkIns === 0 ? missedDays(task.due_date, today) : 0;
  const back = isHabit
    ? ({ to: "/habits", label: "Habits" } as const)
    : ({ to: "/today", label: "Today" } as const);

  const saveTitle = () => {
    const t = title.trim();
    if (!t) {
      setTitle(task.title);
      return;
    }
    if (t !== task.title) update.mutate({ id: task.id, patch: { title: t } });
  };
  const saveNotes = (value = notes) => {
    if (value !== task.notes) update.mutate({ id: task.id, patch: { notes: value } });
  };
  const addToNotes = (text: string) => {
    const next = notes.trim() ? `${notes.trim()}\n\n${text}` : text;
    setNotes(next);
    saveNotes(next);
    toast.success("Added to notes");
  };

  return (
    <div className="space-y-4" data-section={isHabit ? "habits" : undefined}>
      <div className="flex items-center justify-between">
        <Link
          to={back.to}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> {back.label}
        </Link>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              aria-label="Delete"
              className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete “{task.title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                Its check-ins, logged time and voice notes are deleted too.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  await del.mutateAsync(task.id);
                  navigate({ to: back.to });
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-start gap-3">
          <button
            role="checkbox"
            aria-checked={done}
            aria-label="Done today"
            onClick={() => checkIn(task.id, today, !done)}
            className={cn(
              "mt-1.5 grid size-6 shrink-0 place-items-center border-2",
              task.kind === "habit" ? "rounded-md" : "rounded-full",
              done
                ? "border-primary bg-primary text-primary-foreground"
                : "border-muted-foreground/40",
            )}
          >
            {done && (
              <svg
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            aria-label="Title"
            className="w-full bg-transparent text-xl font-semibold tracking-tight outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <OptionPick
            label="Category"
            value={task.category}
            options={CATEGORIES.map((c) => ({ id: c.id as string, label: c.label, dot: c.dot }))}
            onChange={(v) => update.mutate({ id: task.id, patch: { category: v } })}
          />
          {isHabit && !task.finished_at && (
            <span className="inline-flex items-center gap-1" role="group" aria-label="Goal">
              <span className="text-xs text-muted-foreground">Goal</span>
              {[...new Set([...GOAL_PRESETS, task.goal_days])]
                .sort((a, b) => a - b)
                .map((g) => (
                  <button
                    key={g}
                    aria-pressed={task.goal_days === g}
                    disabled={g <= checkIns && task.goal_days !== g}
                    onClick={() => update.mutate({ id: task.id, patch: { goal_days: g } })}
                    className={cn(
                      "h-8 rounded-full px-2.5 text-xs font-medium disabled:opacity-35",
                      task.goal_days === g
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {g}d
                  </button>
                ))}
            </span>
          )}
          {task.kind === "task" && (
            <WhenPick
              task={task}
              late={late > 0}
              onSave={(patch) => update.mutate({ id: task.id, patch })}
              onClear={() => update.mutate({ id: task.id, patch: CLEAR_WHEN })}
            />
          )}
        </div>

        {late > 0 && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
            <span className="size-2 animate-pulse rounded-full bg-destructive-foreground" />
            Missed · {late} day{late === 1 ? "" : "s"} overdue. It stays on Today until done or
            deleted.
          </p>
        )}
        <NotesField value={notes} onChange={setNotes} onSave={saveNotes} />

        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { k: "Today", v: formatDuration(todaySeconds) },
            { k: "Total focus", v: formatDuration(totalSeconds) },
            { k: "Check-ins", v: String(checkIns) },
          ].map((s) => (
            <div key={s.k} className="rounded-lg bg-muted/50 py-2">
              <dt className="text-[11px] text-muted-foreground">{s.k}</dt>
              <dd className="font-mono text-sm font-medium tabular">{s.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {isHabit && <HabitCard task={task} days={days} today={today} />}
      <FocusTimer taskId={task.id} taskTitle={task.title} />
      <VoiceNotes taskId={task.id} onAddToNotes={addToNotes} />
      {isHabit && <ReminderCard task={task} />}
      {!isHabit && checkIns === 0 && <StickyToggle task={task} />}

      {taskLogs.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="text-sm font-medium">Logged sessions</h2>
          <ul className="mt-2 divide-y">
            {taskLogs.slice(0, 20).map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-muted-foreground">
                  {new Date(l.started_at).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    ...timeOpts(),
                  })}
                  <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                    {l.source}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono tabular">{formatDuration(l.duration_seconds)}</span>
                  <button
                    aria-label="Delete session"
                    onClick={() => delLog.mutate(l.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
