import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { z } from "zod";
import { DayAgenda, useDayItems } from "@/components/app/DayAgenda";
import { useToday } from "@/hooks/use-today";
import { completionsQuery, profileQuery, tasksQuery, timeLogsQuery } from "@/lib/data";
import {
  addDays,
  fromDayKey,
  heatLevel,
  isOnDay,
  toDayKey,
  weekdayLabels,
  weekOffset,
} from "@/lib/stats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_main/calendar")({
  validateSearch: z.object({
    day: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
  head: () => ({
    meta: [
      { title: "Calendar — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "description", content: "Look back at past days and plan tasks for future dates." },
      { property: "og:title", content: "Calendar — Sabr" },
      {
        property: "og:description",
        content: "Look back at past days and plan tasks for future dates.",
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
  component: CalendarPage,
});

const LEVEL = ["", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"] as const;

function CalendarPage() {
  const today = useToday();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = search.day ?? today;
  const [month, setMonth] = useState(() => {
    const d = fromDayKey(selected);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const ws = profile.week_start;

  const select = (day: string) =>
    navigate({ search: { day: day === today ? undefined : day }, replace: true });

  const cells = useMemo(() => {
    const first = toDayKey(month);
    const start = addDays(first, -weekOffset(month, ws));
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [month, ws]);

  const stats = useMemo(() => {
    const byTask = new Map<string, Set<string>>();
    const doneCount = new Map<string, number>();
    for (const c of completions) {
      if (!byTask.has(c.task_id)) byTask.set(c.task_id, new Set());
      byTask.get(c.task_id)!.add(c.completed_on);
      doneCount.set(c.completed_on, (doneCount.get(c.completed_on) ?? 0) + 1);
    }
    const planned = new Map<string, number>();
    for (const d of cells) {
      if (d <= today) continue;
      planned.set(
        d,
        tasks.filter(
          (t) => t.kind === "task" && isOnDay(t, byTask.get(t.id) ?? new Set(), d, today),
        ).length,
      );
    }
    const max = Math.max(1, ...cells.map((d) => doneCount.get(d) ?? 0));
    return { doneCount, planned, max };
  }, [completions, tasks, cells, today]);

  const monthIndex = month.getMonth();
  const { done, total } = useDayItems(selected, today);
  const selDate = fromDayKey(selected);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-3 sm:p-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            aria-label="Previous month"
            onClick={() => setMonth(new Date(month.getFullYear(), monthIndex - 1, 1))}
            className="grid size-9 place-items-center rounded-full hover:bg-muted"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="text-center">
            <h1 className="text-base font-semibold">
              {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h1>
            {(selected !== today || toDayKey(month).slice(0, 7) !== today.slice(0, 7)) && (
              <button
                onClick={() => {
                  const d = fromDayKey(today);
                  setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                  select(today);
                }}
                className="text-xs text-primary"
              >
                Back to today
              </button>
            )}
          </div>
          <button
            aria-label="Next month"
            onClick={() => setMonth(new Date(month.getFullYear(), monthIndex + 1, 1))}
            className="grid size-9 place-items-center rounded-full hover:bg-muted"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
          {weekdayLabels(ws).map((d) => (
            <div key={d} className="pb-1">
              {d}
            </div>
          ))}
          {cells.map((d) => {
            const inMonth = fromDayKey(d).getMonth() === monthIndex;
            const count = stats.doneCount.get(d) ?? 0;
            const plannedCount = stats.planned.get(d) ?? 0;
            const lvl = heatLevel(count, stats.max);
            return (
              <button
                key={d}
                onClick={() => {
                  select(d);
                  if (!inMonth)
                    setMonth(new Date(fromDayKey(d).getFullYear(), fromDayKey(d).getMonth(), 1));
                }}
                aria-label={`${fromDayKey(d).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}${count ? `, ${count} done` : ""}${plannedCount ? `, ${plannedCount} planned` : ""}`}
                aria-pressed={d === selected}
                className={cn(
                  "relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm transition-colors",
                  inMonth ? "text-foreground" : "text-muted-foreground/40",
                  lvl > 0 ? LEVEL[lvl] : "hover:bg-muted",
                  lvl >= 3 && "text-primary-foreground",
                  d === today && "font-semibold ring-2 ring-primary ring-inset",
                  d === selected && "outline outline-2 outline-offset-1 outline-foreground",
                )}
              >
                <span className="font-mono tabular">{fromDayKey(d).getDate()}</span>
                {plannedCount > 0 && (
                  <span className="absolute bottom-1 size-1 rounded-full bg-streak" />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-heat-3" /> Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-streak" /> Planned
          </span>
        </div>
      </section>

      <div className="flex items-end justify-between px-1">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {selected === today ? "Today" : selected < today ? "Looking back" : "Planning ahead"}
          </p>
          <h2 className="text-xl font-semibold tracking-tight">
            {selDate.toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </h2>
        </div>
        {selected <= today && total > 0 && (
          <p className="text-sm text-muted-foreground">
            <span className="font-mono font-medium text-foreground tabular">
              {done}/{total}
            </span>{" "}
            done
          </p>
        )}
      </div>

      <DayAgenda key={selected} day={selected} today={today} />
    </div>
  );
}
