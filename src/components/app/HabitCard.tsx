import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { RankBadge, RankLadder, rankText } from "@/components/app/RankBadge";
import {
  checkInsForRank,
  habitStrength,
  rankIndex,
  RANKS,
  restInWeek,
  strengthChange,
} from "@/lib/habits";
import { profileQuery, useUpdateTask, type Task } from "@/lib/data";
import { progressTone, toDayKey } from "@/lib/stats";
import { cn } from "@/lib/utils";

const TONE_BG = { low: "bg-tone-low", mid: "bg-tone-mid", high: "bg-tone-high" } as const;

/** Everything about one habit: rank, milestones, strength and today's check-in. */
export function HabitCard({
  task,
  days,
  today,
  onToggle,
}: {
  task: Task;
  days: Set<string>;
  today: string;
  onToggle?: (done: boolean) => void;
}) {
  const checkIns = days.size;
  const rank = rankIndex(checkIns, task.goal_days);
  const next = RANKS[rank + 1];
  const toNext = next ? checkInsForRank(rank + 1, task.goal_days) - checkIns : 0;
  const start = [toDayKey(new Date(task.created_at)), ...days].sort()[0] ?? today;
  const end = task.finished_at ? toDayKey(new Date(task.finished_at)) : today;
  const rest = new Set(task.rest_days ?? []);
  const strength = habitStrength(days, start, end, rest);
  const change = strengthChange(days, start, end, rest);
  const doneToday = days.has(today);
  const update = useUpdateTask();
  const { data: profile } = useQuery(profileQuery);
  const used = restInWeek(task.rest_days ?? [], today, profile?.week_start ?? 1);
  const resting = !doneToday && rest.has(today);
  const setRest = (rest_days: string[]) => update.mutate({ id: task.id, patch: { rest_days } });

  return (
    <article className="rounded-2xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <RankBadge index={rank} className="size-10" />
        <Link to="/tasks/$taskId" params={{ taskId: task.id }} className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-medium">{task.title}</h3>
          <p className="text-xs text-muted-foreground">
            <span className={cn("font-semibold", rankText(rank))}>{RANKS[rank]?.name}</span>
            {" · "}
            <span className="font-mono tabular">
              {Math.min(checkIns, task.goal_days)}/{task.goal_days}
            </span>{" "}
            days
            {next && !task.finished_at && (
              <>
                {" · "}
                {next.name} in {toNext}
              </>
            )}
          </p>
        </Link>
        {onToggle && (
          <button
            type="button"
            role="checkbox"
            aria-checked={doneToday}
            aria-label={
              doneToday ? `Uncheck "${task.title}" for today` : `Check in "${task.title}" for today`
            }
            onClick={() => onToggle(!doneToday)}
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl border-2 transition-all active:scale-90",
              doneToday
                ? "border-primary bg-primary text-primary-foreground"
                : "border-muted-foreground/30 text-muted-foreground hover:border-primary",
            )}
          >
            <svg
              viewBox="0 0 24 24"
              className={cn("size-5", !doneToday && "opacity-30")}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </button>
        )}
      </div>

      <div className="mt-3">
        <RankLadder index={rank} />
      </div>

      <div className="mt-3">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-muted-foreground">Strength</span>
          <span className="font-mono font-medium tabular">
            {strength}%
            {change !== 0 && (
              <span
                className={cn("ml-1.5", change > 0 ? "text-tone-high" : "text-tone-low")}
                title={change > 0 ? "Up after the last check-in" : "Down after a missed day"}
              >
                {change > 0 ? "▲" : "▼"} {Math.abs(change)}%
              </span>
            )}
          </span>
        </div>
        <div
          className="mt-1 h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Habit strength"
          aria-valuenow={strength}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500",
              TONE_BG[progressTone(strength)],
            )}
            style={{ width: `${strength}%` }}
          />
        </div>
      </div>

      {!task.finished_at && !doneToday && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {resting
              ? "Resting today. No penalty."
              : used
                ? "Rest day used this week."
                : "1 rest day left this week."}
          </span>
          {(resting || !used) && (
            <button
              type="button"
              className="shrink-0 rounded-full border px-4 py-2 font-medium text-foreground"
              onClick={() =>
                setRest(
                  resting
                    ? (task.rest_days ?? []).filter((d) => d !== today)
                    : [...(task.rest_days ?? []), today],
                )
              }
            >
              {resting ? "Undo rest" : "Rest today"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
