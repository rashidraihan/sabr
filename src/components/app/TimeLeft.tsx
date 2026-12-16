import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { profileQuery } from "@/lib/data";
import { timeLeft } from "@/lib/time-left";

/** A slim strip: how much of the day, week, month and year is still ahead. */
export function TimeLeft() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(id);
  }, []);
  const { data: profile } = useQuery(profileQuery);
  const left = timeLeft(now, profile?.week_start ?? 1);
  const items = [
    { k: "Day", v: left.day },
    { k: "Week", v: left.week },
    { k: "Month", v: left.month },
    { k: "Year", v: left.year },
  ];
  return (
    <div
      className="mx-auto grid max-w-3xl grid-cols-4 gap-2.5 px-4 pb-2"
      aria-label="Time left in this day, week, month and year"
    >
      {items.map((i) => (
        <div key={i.k} className="min-w-0" title={`${i.v}% of this ${i.k.toLowerCase()} left`}>
          <div className="flex items-baseline justify-between text-[10px] leading-none text-muted-foreground">
            <span>{i.k}</span>
            <span className="font-mono tabular text-foreground/80">
              {i.v}%<span className="font-sans text-muted-foreground max-[359px]:hidden"> left</span>
            </span>
          </div>
          <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary/70" style={{ width: `${i.v}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
