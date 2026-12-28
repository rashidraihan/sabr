import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trophy } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { HabitCard } from "@/components/app/HabitCard";
import { RankBadge } from "@/components/app/RankBadge";
import { useCheckIn } from "@/hooks/use-check-in";
import { useToday } from "@/hooks/use-today";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { completionsQuery, tasksQuery, useCreateTask, useRestartHabit } from "@/lib/data";
import {
  activeHabits,
  clampGoal,
  DEFAULT_GOAL,
  GOAL_PRESETS,
  HABIT_LIMIT,
  MAX_GOAL,
  MIN_GOAL,
  nextGoal,
  RANKS,
} from "@/lib/habits";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_main/habits")({
  head: () => ({
    meta: [
      { title: "Habits — Sabr" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        name: "description",
        content: "Up to three habits at a time, each with a goal, a rank and a strength meter.",
      },
      { property: "og:title", content: "Habits — Sabr" },
      {
        property: "og:description",
        content: "Up to three habits at a time, each with a goal, a rank and a strength meter.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tasksQuery),
      context.queryClient.ensureQueryData(completionsQuery),
    ]),
  component: HabitsPage,
});

function HabitsPage() {
  const today = useToday();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const checkIn = useCheckIn();
  const restart = useRestartHabit();

  const daysByTask = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const c of completions) {
      if (!m.has(c.task_id)) m.set(c.task_id, new Set());
      m.get(c.task_id)!.add(c.completed_on);
    }
    return m;
  }, [completions]);

  const active = activeHabits(tasks);
  const reached = tasks
    .filter((t) => t.kind === "habit" && t.finished_at)
    .sort((a, b) => (b.finished_at ?? "").localeCompare(a.finished_at ?? ""));
  const free = HABIT_LIMIT - active.length;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Habits</h1>
          <p className="text-balance text-sm text-muted-foreground">
            <span className="whitespace-nowrap">Up to {HABIT_LIMIT} at a time.</span>{" "}
            <span className="whitespace-nowrap">Reaching a goal opens a slot.</span>
          </p>
        </div>
        <div
          className="flex items-center gap-1.5"
          aria-label={`${active.length} of ${HABIT_LIMIT} slots used`}
        >
          {Array.from({ length: HABIT_LIMIT }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-3 rotate-45 rounded-[3px]",
                i < active.length ? "bg-primary" : "border-2 border-muted-foreground/30",
              )}
            />
          ))}
        </div>
      </div>

      {free > 0 ? (
        <NewHabit />
      ) : (
        <p className="rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          All {HABIT_LIMIT} slots are in use. Reach a goal to open the next one.
        </p>
      )}

      {active.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <RankBadge index={0} className="mx-auto size-10" />
          <p className="mt-3 font-medium">No habits yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start with one small thing you'd like to do every day.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {active.map((t) => (
            <HabitCard
              key={t.id}
              task={t}
              days={daysByTask.get(t.id) ?? new Set()}
              today={today}
              onToggle={(done) => checkIn(t.id, today, done)}
            />
          ))}
        </div>
      )}

      {reached.length > 0 && (
        <section>
          <h2 className="mb-2 flex items-center gap-1.5 px-1 text-sm font-medium text-muted-foreground">
            <Trophy className="size-4" /> Goals reached ({reached.length})
          </h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {reached.map((t) => {
              const goal = nextGoal(t.goal_days);
              return (
                <li key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                  <RankBadge index={RANKS.length - 1} className="size-7" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.goal_days} days ·{" "}
                      {new Date(
                        [...(daysByTask.get(t.id) ?? [])].sort()[0] ?? t.created_at,
                      ).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      –{" "}
                      {new Date(t.finished_at ?? "").toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <button
                    disabled={free <= 0 || restart.isPending}
                    title={free <= 0 ? "Free a slot first" : undefined}
                    onClick={() =>
                      restart.mutate(
                        { id: t.id, goal },
                        {
                          onSuccess: () => toast.success(`New goal: ${goal} days`),
                          onError: (e) => toast.error(e.message),
                        },
                      )
                    }
                    className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted disabled:opacity-40"
                  >
                    Go for {goal} days
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="rounded-2xl bg-muted/50 p-4 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          {RANKS.map((r, i) => (
            <span key={r.id} className="inline-flex items-center gap-1">
              <RankBadge index={i} className="size-3.5" />
              {r.name}
              {i < RANKS.length - 1 && <span className="opacity-40">›</span>}
            </span>
          ))}
        </div>
        <p className="mt-2 text-pretty">
          Each check-in needs a 1-minute voice note about how you did it, and moves the habit up the
          ranks; Radiant means the goal is reached. A done day closes 10% of the gap to 100%
          strength; a missed day takes 5% of what you have. One rest day a week changes nothing and
          keeps your streak.
        </p>
      </section>
    </div>
  );
}

function NewHabit() {
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState<number>(DEFAULT_GOAL);
  const [custom, setCustom] = useState("");
  const [category, setCategory] = useState<CategoryId>("health");
  const create = useCreateTask();
  const isCustom = !GOAL_PRESETS.includes(goal as (typeof GOAL_PRESETS)[number]) || custom !== "";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    try {
      await create.mutateAsync({
        title: t,
        kind: "habit",
        category,
        due_date: null,
        goal_days: goal,
      });
      setTitle("");
      toast.success(`Added — goal ${goal} days`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add that. Try again.");
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border bg-card p-2 focus-within:ring-2 focus-within:ring-ring/30"
    >
      <div className="flex items-center gap-2 px-2">
        <Plus className="size-5 shrink-0 text-primary" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New habit, e.g. “Read 10 pages”"
          aria-label="New habit"
          className="h-10 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={!title.trim() || create.isPending}
          className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-40"
        >
          Add
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t px-1 pt-2">
        <span className="px-1 text-xs text-muted-foreground">Goal</span>
        {GOAL_PRESETS.map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={goal === g && custom === ""}
            onClick={() => {
              setGoal(g);
              setCustom("");
            }}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              goal === g && custom === ""
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {g} days
          </button>
        ))}
        <label
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
            isCustom ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          <input
            type="number"
            inputMode="numeric"
            min={MIN_GOAL}
            max={MAX_GOAL}
            value={custom}
            placeholder="Own"
            aria-label="Your own goal in days"
            onChange={(e) => {
              setCustom(e.target.value);
              if (e.target.value) setGoal(clampGoal(Number(e.target.value)));
              else setGoal(DEFAULT_GOAL);
            }}
            className="w-10 bg-transparent text-center outline-none placeholder:text-current placeholder:opacity-70"
          />
          days
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-1 pt-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs",
              category === c.id
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className={cn("size-2 rounded-full", c.dot)} /> {c.label}
          </button>
        ))}
      </div>
    </form>
  );
}
