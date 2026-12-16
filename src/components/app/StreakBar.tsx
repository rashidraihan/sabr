import { Flame } from "lucide-react";
import { addDays, fromDayKey } from "@/lib/stats";
import { cn } from "@/lib/utils";

export function StreakBar({
  streak,
  best,
  activeDays,
  today,
}: {
  streak: number;
  best: number;
  activeDays: Set<string>;
  today: string;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <section
      className="flex items-center gap-4 rounded-2xl border bg-card px-4 py-3"
      aria-label="Streak"
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-10 place-items-center rounded-full",
            streak > 0 ? "bg-streak/15 text-streak" : "bg-muted text-muted-foreground",
          )}
        >
          <Flame className="size-5" fill={streak > 0 ? "currentColor" : "none"} />
        </span>
        <div className="leading-tight">
          <div className="font-mono text-xl font-medium tabular">
            {streak}
            <span className="ml-1 font-sans text-sm font-normal text-muted-foreground">
              day{streak === 1 ? "" : "s"}
            </span>
          </div>
          <div className="text-xs text-muted-foreground">Best {best}</div>
        </div>
      </div>
      <div className="ml-auto flex gap-1.5">
        {days.map((d) => {
          const on = activeDays.has(d);
          const label = fromDayKey(d).toLocaleDateString(undefined, { weekday: "narrow" });
          return (
            <div key={d} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "size-6 rounded-md transition-colors sm:size-7",
                  on ? "bg-primary" : "bg-heat-0",
                  d === today && !on && "ring-2 ring-primary/40 ring-inset",
                )}
                title={d}
              />
              <span
                className={cn(
                  "text-[10px] text-muted-foreground",
                  d === today && "font-semibold text-foreground",
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
