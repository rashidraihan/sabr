// The two big moments: everything done today (with fire), and a new rank.
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useDayItems } from "@/components/app/DayAgenda";
import { RankBadge } from "@/components/app/RankBadge";
import { useToday } from "@/hooks/use-today";
import { completionsQuery, tasksQuery } from "@/lib/data";
import { buzz } from "@/lib/buzz";
import { RANKS } from "@/lib/habits";
import { currentStreak, restDays } from "@/lib/stats";

export const RANK_UP = "sabr:rank-up";

type Moment = { streak: number } | { rank: number; title: string };

export function Celebration() {
  const today = useToday();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const { done, total } = useDayItems(today, today);
  const [moments, setMoments] = useState<Moment[]>([]);
  const before = useRef({ today, done });

  useEffect(() => {
    const was = before.current;
    before.current = { today, done };
    // Only when the last item gets checked, not on opening or deleting.
    if (was.today !== today || done <= was.done || done !== total) return;
    try {
      if (localStorage.getItem("sabr:all-done") === today) return;
      localStorage.setItem("sabr:all-done", today);
    } catch {
      /* still celebrate */
    }
    const days = new Set(completions.map((c) => c.completed_on));
    const streak = currentStreak(days, today, restDays(tasks));
    setMoments((m) => [...m, { streak }]);
    buzz([50, 60, 50, 60, 120]);
  }, [today, done, total, tasks, completions]);

  useEffect(() => {
    const up = (e: Event) => {
      setMoments((m) => [...m, (e as CustomEvent<{ rank: number; title: string }>).detail]);
      buzz([30, 50, 80]);
    };
    window.addEventListener(RANK_UP, up);
    return () => window.removeEventListener(RANK_UP, up);
  }, []);

  const moment = moments[0];
  if (!moment) return null;

  return (
    <button
      type="button"
      autoFocus
      onClick={() => setMoments((m) => m.slice(1))}
      className="celebrate fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 overflow-hidden bg-black/90 p-6 text-center text-white"
    >
      {Array.from({ length: 40 }, (_, i) => (
        <i
          key={i}
          aria-hidden="true"
          className="confetti"
          style={{ "--i": i, left: `${(i * 37) % 100}%` } as CSSProperties}
        />
      ))}
      {"streak" in moment ? (
        <>
          <span className="fire" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="text-8xl font-bold leading-none">{moment.streak}</span>
          <span className="text-2xl font-semibold">day streak</span>
          <span className="text-sm opacity-70">Everything done today. Tap to close.</span>
        </>
      ) : (
        <>
          <RankBadge index={moment.rank} className="rank-flip size-32" />
          <span className="text-3xl font-bold">{RANKS[moment.rank]?.name}</span>
          <span className="text-sm opacity-70">Rank up: {moment.title}. Tap to close.</span>
        </>
      )}
    </button>
  );
}
