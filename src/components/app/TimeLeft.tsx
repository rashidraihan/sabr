import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { profileQuery } from "@/lib/data";
import { formatLeft, timeLeft, timeLeftMs } from "@/lib/time-left";

const R = 13;
const CIRCUMFERENCE = 2 * Math.PI * R;

function Ring({ pct }: { pct: number }) {
  // Start empty and fill in, so the rings glide into place when the app opens.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  return (
    <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
      <circle cx="16" cy="16" r={R} fill="none" strokeWidth="3" className="stroke-muted" />
      <circle
        cx="16"
        cy="16"
        r={R}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-primary transition-[stroke-dasharray] duration-700 ease-out"
        strokeDasharray={`${(shown / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        transform="rotate(-90 16 16)"
      />
      <text
        x="16"
        y="19"
        textAnchor="middle"
        fontSize={pct >= 100 ? 7.5 : 9}
        fontWeight="500"
        className="fill-foreground tabular"
      >
        {pct}%
      </text>
    </svg>
  );
}

/** A slim strip of rings: how much of the day, week, month and year is still ahead. */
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
  return (
    <div
      className="mx-auto grid max-w-3xl grid-cols-4 gap-1.5 px-4 pb-2"
      aria-label="Time left in this day, week, month and year"
    >
      {items.map((i) => (
        <div
          key={i.k}
          className="flex min-w-0 items-center gap-1.5"
          title={`${i.v}% of this ${i.k.toLowerCase()} left (${i.t})`}
        >
          <Ring pct={i.v} />
          <div className="min-w-0 leading-tight">
            <div className="text-[10px] text-muted-foreground">{i.k}</div>
            <div className="truncate text-xs font-medium tabular max-[349px]:hidden">{i.t}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
