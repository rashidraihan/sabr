import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { HeatMap } from "@/components/app/HeatMap";
import { useToday } from "@/hooks/use-today";
import { categoryOf } from "@/lib/categories";
import { completionsQuery, profileQuery, tasksQuery } from "@/lib/data";
import {
  addDays,
  currentStreak,
  fromDayKey,
  longestStreak,
  mostActive,
  restDays,
} from "@/lib/stats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_main/streaks")({
  head: () => ({
    meta: [
      { title: "Streak board — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content:
          "Every year of daily check-ins on a contribution-style heat map, plus your busiest periods.",
      },
      { property: "og:title", content: "Streak board — Sabr" },
      {
        property: "og:description",
        content:
          "Every year of daily check-ins on a contribution-style heat map, plus your busiest periods.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(completionsQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  component: StreaksPage,
});

function StreaksPage() {
  const today = useToday();
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const [selected, setSelected] = useState<string | null>(today);
  // "last" = the 12 months ending today; otherwise a calendar year like "2025".
  const [period, setPeriod] = useState<string>("last");

  const years = useMemo(() => {
    const thisYear = Number(today.slice(0, 4));
    const first = Math.min(
      thisYear - 1,
      ...completions.map((c) => Number(c.completed_on.slice(0, 4))),
    );
    return Array.from({ length: thisYear - first + 1 }, (_, i) => String(thisYear - i));
  }, [completions, today]);

  const start = period === "last" ? addDays(today, -364) : `${period}-01-01`;
  const end = period === "last" ? today : `${period}-12-31`;

  const { counts, yearTotal, activeDays } = useMemo(() => {
    const counts = new Map<string, number>();
    let yearTotal = 0;
    for (const c of completions) {
      counts.set(c.completed_on, (counts.get(c.completed_on) ?? 0) + 1);
      if (c.completed_on >= start && c.completed_on <= end) yearTotal++;
    }
    return { counts, yearTotal, activeDays: new Set(counts.keys()) };
  }, [completions, start, end]);
  const peaks = useMemo(() => mostActive(counts, profile.week_start), [counts, profile.week_start]);

  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const selectedItems = selected
    ? completions
        .filter((c) => c.completed_on === selected)
        .map((c) => taskById.get(c.task_id))
        .filter((t) => t !== undefined)
    : [];
  const daysActiveYear = [...activeDays].filter((d) => d >= start && d <= end).length;
  const periodDays =
    Math.round((fromDayKey(end).getTime() - fromDayKey(start).getTime()) / 864e5) + 1;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Streak board</h1>
        <p className="text-sm text-muted-foreground">
          <span className="font-mono tabular text-foreground">{yearTotal}</span> check-ins{" "}
          {period === "last" ? "in the last 12 months" : `in ${period}`}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { k: "Current streak", v: currentStreak(activeDays, today, restDays(tasks)), u: "days" },
          { k: "Longest streak", v: longestStreak(activeDays, restDays(tasks)), u: "days" },
          { k: "Active days", v: daysActiveYear, u: `/ ${periodDays}` },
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

      <section className="rounded-2xl border bg-card p-3 sm:p-4">
        <div
          className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1"
          role="tablist"
          aria-label="Year"
        >
          {[
            { id: "last", label: "Last 12 months" },
            ...years.map((y) => ({ id: y, label: y })),
          ].map((o) => (
            <button
              key={o.id}
              role="tab"
              aria-selected={period === o.id}
              onClick={() => setPeriod(o.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium",
                period === o.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        <HeatMap
          start={start}
          end={end}
          today={today}
          weekStart={profile.week_start}
          counts={counts}
          selected={selected}
          onSelect={setSelected}
        />
      </section>

      <section className="rounded-2xl border bg-card p-4">
        <h2 className="text-sm font-medium">Most active</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3">
          {[
            { k: "Day", v: peaks.day },
            { k: "Week", v: peaks.week },
            { k: "Month", v: peaks.month },
            { k: "Year", v: peaks.year },
          ].map(({ k, v }) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] text-muted-foreground">{k}</dt>
              <dd className="text-sm font-medium">
                {v ? (
                  <>
                    <span className="block truncate">{v.label}</span>
                    <span className="font-mono text-xs font-normal text-muted-foreground tabular">
                      {v.count} {v.count === 1 ? "check-in" : "check-ins"}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {selected && (
        <section className="rounded-2xl border bg-card p-4">
          <h2 className="text-sm font-medium">
            {fromDayKey(selected).toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            <span className="ml-2 font-mono text-xs text-muted-foreground tabular">
              {selectedItems.length} done
            </span>
          </h2>
          {selectedItems.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No check-ins this day.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {selectedItems.map((t) => (
                <li key={t.id}>
                  <Link
                    to="/tasks/$taskId"
                    params={{ taskId: t.id }}
                    className="flex items-center gap-2 text-sm hover:underline"
                  >
                    <span className={cn("size-2 rounded-full", categoryOf(t.category).dot)} />{" "}
                    {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
