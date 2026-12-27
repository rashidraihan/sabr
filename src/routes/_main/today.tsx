import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { DayAgenda, useDayItems } from "@/components/app/DayAgenda";
import { StreakBar } from "@/components/app/StreakBar";
import { useToday } from "@/hooks/use-today";
import { completionsQuery, tasksQuery, timeLogsQuery } from "@/lib/data";
import { currentStreak, fromDayKey, longestStreak, progressTone, restDays } from "@/lib/stats";
import { cn } from "@/lib/utils";

const TONE_BG = { low: "bg-tone-low", mid: "bg-tone-mid", high: "bg-tone-high" } as const;

export const Route = createFileRoute("/_main/today")({
  head: () => ({
    meta: [
      { title: "Today — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Your habits and tasks for today, with progress and streak.",
      },
      { property: "og:title", content: "Today — Sabr" },
      {
        property: "og:description",
        content: "Your habits and tasks for today, with progress and streak.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(completionsQuery),
      context.queryClient.ensureQueryData(timeLogsQuery),
    ]),
  component: TodayPage,
});

function TodayPage() {
  const today = useToday();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const activeDays = useMemo(() => new Set(completions.map((c) => c.completed_on)), [completions]);
  const { done, total, pct } = useDayItems(today, today);

  return (
    <div className="space-y-4">
      <StreakBar
        streak={currentStreak(activeDays, today, restDays(tasks))}
        best={longestStreak(activeDays, restDays(tasks))}
        activeDays={activeDays}
        today={today}
      />

      <section className="space-y-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {fromDayKey(today).toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            <span className="font-mono font-medium text-foreground tabular">
              {done}/{total}
            </span>{" "}
            done · <span className="font-mono tabular">{pct}%</span>
          </p>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily goal progress"
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width,background-color] duration-500",
              TONE_BG[progressTone(pct)],
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      <DayAgenda key={today} day={today} today={today} />
    </div>
  );
}
