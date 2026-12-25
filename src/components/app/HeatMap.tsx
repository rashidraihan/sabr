import {
  buildHeatGrid,
  fromDayKey,
  heatLevel,
  weekdayLabels,
  type DayKey,
  type WeekStart,
} from "@/lib/stats";
import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";

const LEVEL = ["bg-heat-0", "bg-heat-1", "bg-heat-2", "bg-heat-3", "bg-heat-4"] as const;

/** A year of check-ins in fixed-size squares; scrolls sideways on small screens, starting at the newest week. */
export function HeatMap({
  start,
  end,
  today,
  weekStart,
  counts,
  selected,
  onSelect,
}: {
  start: DayKey;
  end: DayKey;
  today: DayKey;
  weekStart: WeekStart;
  counts: Map<DayKey, number>;
  selected: DayKey | null;
  onSelect: (d: DayKey) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [start, end]);
  const grid = buildHeatGrid(end, counts, { start, weekStart });
  const max = Math.max(1, ...counts.values());
  const labels = weekdayLabels(weekStart);
  const monthLabels = grid.map((col, i) => {
    const first = col.find((c) => c.inRange) ?? col[0]!;
    const m = fromDayKey(first.day).getMonth();
    const prevCol = grid[i - 1];
    const prev = prevCol
      ? fromDayKey((prevCol.find((c) => c.inRange) ?? prevCol[0]!).day).getMonth()
      : -1;
    const nextCol = grid[i + 1];
    const nextM = nextCol
      ? fromDayKey((nextCol.find((c) => c.inRange) ?? nextCol[0]!).day).getMonth()
      : m;
    // Skip a label that would collide with the next month's (a month starting mid-week at the edge).
    if (i === 0 && nextM !== m) return "";
    return m !== prev && i < grid.length - 1
      ? fromDayKey(first.day).toLocaleDateString(undefined, { month: "short" })
      : "";
  });
  const cols = { gridTemplateColumns: `1.75rem repeat(${grid.length}, 12px)` };

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="w-max">
          <div className="grid gap-[3px] text-[10px] text-muted-foreground" style={cols}>
            <span />
            {monthLabels.map((l, i) => (
              <span key={i} className="overflow-visible whitespace-nowrap">
                {l}
              </span>
            ))}
          </div>
          <div className="mt-1 grid gap-[3px]" style={cols}>
            <div className="grid grid-rows-7 gap-[3px] text-[10px] text-muted-foreground">
              {labels.map((d, i) => (
                <span key={d} className="flex items-center leading-none">
                  {i % 2 === 1 ? d.slice(0, 3) : ""}
                </span>
              ))}
            </div>
            {grid.map((col, i) => (
              <div key={i} className="grid grid-rows-7 gap-[3px]">
                {col.map((cell) =>
                  cell.inRange && cell.day <= today ? (
                    <button
                      key={cell.day}
                      onClick={() => onSelect(cell.day)}
                      title={`${cell.count} completed · ${fromDayKey(cell.day).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}`}
                      aria-label={`${cell.day}: ${cell.count} completed`}
                      className={cn(
                        "size-3 rounded-[3px]",
                        LEVEL[heatLevel(cell.count, max)],
                        selected === cell.day &&
                          "ring-2 ring-foreground ring-offset-1 ring-offset-card",
                        cell.day === today && "outline outline-1 outline-primary/60",
                      )}
                    />
                  ) : (
                    <span
                      key={cell.day}
                      className={cn("size-3 rounded-[3px]", cell.inRange && "bg-heat-0/40")}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
        Less{" "}
        {LEVEL.map((c) => (
          <span key={c} className={cn("size-[11px] rounded-[3px]", c)} />
        ))}{" "}
        More
      </div>
    </div>
  );
}
