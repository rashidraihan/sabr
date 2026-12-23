import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { profileQuery } from "@/lib/data";
import { formatLeft, timeLeft, timeLeftMs } from "@/lib/time-left";

// Four concentric rings, outer to inner: day, week, month, year.
const RADII = [29, 23, 17, 11];
const COLORS = ["var(--orbit-day)", "var(--orbit-week)", "var(--orbit-month)", "var(--orbit-year)"];

/** Day, week, month and year left: one dial with a legend, so no number ever gets cut off. */
export function TimeLeft() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);
  const { data: profile } = useQuery(profileQuery);
  const weekStart = profile?.week_start ?? 1;
  const pct = timeLeft(now, weekStart);
  const ms = timeLeftMs(now, weekStart);
  const items = [
    { k: "Day", v: pct.day, t: formatLeft(ms.day) },
    { k: "Week", v: pct.week, t: formatLeft(ms.week) },
    { k: "Month", v: pct.month, t: formatLeft(ms.month) },
    { k: "Year", v: pct.year, t: formatLeft(ms.year) },
  ];

  // Start empty and fill in, so the rings glide into place when the app opens.
  const [shown, setShown] = useState([0, 0, 0, 0]);
  const key = items.map((i) => i.v).join(",");
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(items.map((i) => i.v)));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div
      className="mx-auto flex max-w-3xl items-center gap-3 px-4 pb-2.5"
      aria-label="Time left in this day, week, month and year"
    >
      <svg viewBox="0 0 68 68" className="size-[60px] shrink-0" aria-hidden="true">
        {items.map((i, n) => {
          const r = RADII[n] ?? 11;
          const c = 2 * Math.PI * r;
          return (
            <g key={i.k}>
              <circle
                cx="34"
                cy="34"
                r={r}
                fill="none"
                strokeWidth="4.2"
                className="stroke-muted"
              />
              <circle
                cx="34"
                cy="34"
                r={r}
                fill="none"
                strokeWidth="4.2"
                strokeLinecap="round"
                data-orbit-ring={i.k}
                style={{ stroke: COLORS[n] }}
                className="transition-[stroke-dasharray] duration-700 ease-out"
                strokeDasharray={`${((shown[n] ?? 0) / 100) * c} ${c}`}
                transform="rotate(-90 34 34)"
              />
            </g>
          );
        })}
      </svg>
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1.5">
        {items.map((i, n) => (
          <div
            key={i.k}
            className="flex min-w-0 items-start gap-1.5"
            title={`${i.v}% of this ${i.k.toLowerCase()} left`}
          >
            <span
              className="mt-[3px] size-2 shrink-0 rounded-full"
              style={{ backgroundColor: COLORS[n] }}
              aria-hidden="true"
            />
            <div className="min-w-0 leading-tight">
              <div className="text-[10px] text-muted-foreground">
                {i.k} <span className="tabular">{i.v}%</span>
              </div>
              <div className="whitespace-nowrap text-[13px] font-medium tabular">{i.t}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
