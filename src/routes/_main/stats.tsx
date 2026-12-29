import { START_TOUR } from "@/components/app/Tour";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { BackupCard } from "@/components/app/BackupCard";
import { HoursChart } from "@/components/app/HoursChart";
import { useToday } from "@/hooks/use-today";
import { UpdateCard } from "@/components/app/UpdateCard";
import { categoryOf } from "@/lib/categories";
import {
  completionsQuery,
  profileQuery,
  tasksQuery,
  timeLogsQuery,
  useUpdateProfile,
} from "@/lib/data";
import {
  addDays,
  bucketHours,
  completionRate,
  currentStreak,
  formatDuration,
  fromDayKey,
  longestStreak,
  rangeBounds,
  shiftAnchor,
  toDayKey,
  WEEK_STARTS,
  type Range,
  restDays,
} from "@/lib/stats";
import { effectiveTimeFormat, TIME_FORMATS } from "@/lib/time-format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_main/stats")({
  head: () => ({
    meta: [
      { title: "Profile & stats — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Focus hours, streaks and completion rates by day, week, month and year.",
      },
      { property: "og:title", content: "Profile & stats — Sabr" },
      {
        property: "og:description",
        content: "Focus hours, streaks and completion rates by day, week, month and year.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(completionsQuery),
      context.queryClient.ensureQueryData(timeLogsQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  component: StatsPage,
});

const RANGES: { id: Range; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];

function periodLabel(range: Range, start: string, end: string) {
  const s = fromDayKey(start);
  if (range === "day")
    return s.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if (range === "week")
    return `${s.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${fromDayKey(end).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
  if (range === "month") return s.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  return String(s.getFullYear());
}

function StatsPage() {
  const today = useToday();
  const updateProfile = useUpdateProfile();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const { data: logs } = useSuspenseQuery(timeLogsQuery);
  const { data: me } = useSuspenseQuery(profileQuery);
  const [range, setRange] = useState<Range>("week");
  const [anchor, setAnchor] = useState(today);
  const [name, setName] = useState(me.display_name);
  useEffect(() => setName(me.display_name), [me.display_name]);

  const ws = me.week_start;
  const { start, end } = rangeBounds(range, anchor, ws);
  const atPresent = end >= today;
  const buckets = useMemo(() => bucketHours(range, anchor, logs, ws), [range, anchor, logs, ws]);
  const rangeSeconds = logs
    .filter((l) => l.logged_on >= start && l.logged_on <= end)
    .reduce((s, l) => s + l.duration_seconds, 0);
  const totalSeconds = logs.reduce((s, l) => s + l.duration_seconds, 0);
  const activeDays = useMemo(() => new Set(completions.map((c) => c.completed_on)), [completions]);

  const rates = useMemo(() => {
    const last = end < today ? end : today;
    const doneByTask = new Map<string, string[]>();
    for (const c of completions) {
      if (!doneByTask.has(c.task_id)) doneByTask.set(c.task_id, []);
      doneByTask.get(c.task_id)!.push(c.completed_on);
    }
    let habitExpected = 0;
    let habitDone = 0;
    let taskTotal = 0;
    let taskDone = 0;
    for (const t of tasks) {
      const created = toDayKey(new Date(t.created_at));
      const days = doneByTask.get(t.id) ?? [];
      if (t.kind === "habit") {
        const from = created > start ? created : start;
        for (let d = from; d <= last; d = addDays(d, 1)) habitExpected++;
        habitDone += days.filter((d) => d >= start && d <= last).length;
      } else {
        const anchorDay = t.due_date ?? created;
        if (anchorDay >= start && anchorDay <= end) {
          taskTotal++;
          if (days.length > 0) taskDone++;
        }
      }
    }
    return {
      habits: completionRate(habitDone, habitExpected),
      tasks: completionRate(taskDone, taskTotal),
      overall: completionRate(habitDone + taskDone, habitExpected + taskTotal),
      hasData: habitExpected + taskTotal > 0,
    };
  }, [tasks, completions, start, end, today]);

  const topTasks = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of logs)
      if (l.logged_on >= start && l.logged_on <= end)
        m.set(l.task_id, (m.get(l.task_id) ?? 0) + l.duration_seconds);
    const byId = new Map(tasks.map((t) => [t.id, t]));
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, s]) => ({ task: byId.get(id), seconds: s }));
  }, [logs, tasks, start, end]);

  async function saveName() {
    const v = name.trim();
    if (v === me.display_name) return;
    updateProfile.mutate({ display_name: v }, { onSuccess: () => toast.success("Name saved") });
  }

  const initials = (name || "D").trim().slice(0, 1).toUpperCase();

  return (
    <div className="space-y-4">
      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            placeholder="Your name"
            aria-label="Display name"
            className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none placeholder:text-muted-foreground"
          />
          <p className="truncate text-xs text-muted-foreground">Saved on this device</p>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            k: "Current streak",
            v: `${currentStreak(activeDays, today, restDays(tasks))}`,
            u: "days",
          },
          { k: "Longest streak", v: `${longestStreak(activeDays, restDays(tasks))}`, u: "days" },
          { k: "Total focused", v: (totalSeconds / 3600).toFixed(1), u: "hours" },
          { k: "Completion", v: `${rates.overall}`, u: `% this ${range}` },
        ].map((s) => (
          <div key={s.k} className="rounded-2xl border bg-card p-3">
            <div className="text-[11px] text-muted-foreground">{s.k}</div>
            <div className="mt-0.5 font-mono text-2xl font-medium tabular">
              {s.v}
              <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">
                {s.u}
              </span>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Working hours</h2>
          <div
            className="inline-flex rounded-full bg-muted p-0.5"
            role="tablist"
            aria-label="Date range"
          >
            {RANGES.map((r) => (
              <button
                key={r.id}
                role="tab"
                aria-selected={range === r.id}
                onClick={() => {
                  setRange(r.id);
                  setAnchor(today);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium",
                  range === r.id ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <button
            aria-label="Previous period"
            onClick={() => setAnchor((a) => shiftAnchor(range, a, -1))}
            className="grid size-8 place-items-center rounded-full hover:bg-muted"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="text-center">
            <div className="text-sm font-medium">{periodLabel(range, start, end)}</div>
            <div className="font-mono text-xs text-muted-foreground tabular">
              {formatDuration(rangeSeconds)} focused
            </div>
          </div>
          <button
            aria-label="Next period"
            disabled={atPresent}
            onClick={() => setAnchor((a) => shiftAnchor(range, a, 1))}
            className="grid size-8 place-items-center rounded-full hover:bg-muted disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="mt-2">
          <HoursChart data={buckets} />
        </div>
      </section>

      <section className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-4">
          <h2 className="text-sm font-medium">Completion rates</h2>
          {rates.hasData ? (
            <div className="mt-3 space-y-3">
              {[
                { k: "Habits", v: rates.habits },
                { k: "Tasks", v: rates.tasks },
              ].map((r) => (
                <div key={r.k}>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{r.k}</span>
                    <span className="font-mono tabular">{r.v}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${r.v}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Nothing scheduled in this period.</p>
          )}
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <h2 className="text-sm font-medium">Most focused</h2>
          {topTasks.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Start a timer on any task to see it here.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {topTasks.map(({ task, seconds }, i) => (
                <li key={task?.id ?? i} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        categoryOf(task?.category ?? "").dot,
                      )}
                    />
                    <span className="truncate">{task?.title ?? "Deleted item"}</span>
                  </span>
                  <span className="font-mono text-xs tabular text-muted-foreground">
                    {formatDuration(seconds)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <BackupCard />

      <UpdateCard />

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <div>
          <h2 className="text-sm font-medium">Week starts on</h2>
          <p className="text-xs text-muted-foreground">
            Used by the calendar, streak board and charts.
          </p>
        </div>
        <div
          className="inline-flex rounded-full bg-muted p-0.5"
          role="radiogroup"
          aria-label="Week starts on"
        >
          {WEEK_STARTS.map((w) => (
            <button
              key={w.id}
              role="radio"
              aria-checked={ws === w.id}
              onClick={() => updateProfile.mutate({ week_start: w.id })}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium",
                ws === w.id ? "bg-card shadow-sm" : "text-muted-foreground",
              )}
            >
              {w.label}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <h2 className="text-sm font-medium">Time format</h2>
        <div
          className="inline-flex rounded-full bg-muted p-0.5"
          role="radiogroup"
          aria-label="Time format"
        >
          {TIME_FORMATS.map((f) => (
            <button
              key={f.id}
              role="radio"
              aria-checked={effectiveTimeFormat(me.time_format) === f.id}
              onClick={() => updateProfile.mutate({ time_format: f.id })}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium",
                effectiveTimeFormat(me.time_format) === f.id
                  ? "bg-card shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
        <h2 className="text-sm font-medium">How Sabr works</h2>
        <button
          type="button"
          className="rounded-full border px-4 py-2 text-xs font-medium"
          onClick={() => {
            try {
              localStorage.removeItem("sabr:swiped");
            } catch {
              /* the hint is already showing then */
            }
            window.dispatchEvent(new Event(START_TOUR));
          }}
        >
          Take the tour
        </button>
      </section>
    </div>
  );
}
