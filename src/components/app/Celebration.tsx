// The two big moments: everything done today (over a picture), and a new rank.
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { useDayItems } from "@/components/app/DayAgenda";
import { CelebrationArt } from "@/components/app/CelebrationArt";
import { RankBadge } from "@/components/app/RankBadge";
import { useToday } from "@/hooks/use-today";
import { completionsQuery, tasksQuery } from "@/lib/data";
import { buzz } from "@/lib/buzz";
import { setFullscreen } from "@/lib/native-notify";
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
  const before = useRef({ today, done, total });

  useEffect(() => {
    const was = before.current;
    before.current = { today, done, total };
    // Every time a check-in completes the day (not on opening, adding or deleting).
    if (was.today !== today || was.total !== total || done <= was.done || done !== total) return;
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
  const showing = !!moment;

  // No pop-up should sit on top of the big moment.
  useEffect(() => {
    if (!showing) return;
    toast.dismiss();
    setFullscreen(true);
    return () => setFullscreen(false);
  }, [showing]);

  if (!moment) return null;

  return (
    <button
      type="button"
      autoFocus
      onClick={() => setMoments((m) => m.slice(1))}
      className="celebrate fixed inset-0 outline-none focus-visible:outline-none z-[100] flex flex-col items-center justify-center gap-3 overflow-hidden bg-black p-6 text-center text-white"
    >
      {Array.from({ length: 22 }, (_, i) => (
        <i
          key={i}
          aria-hidden="true"
          className="confetti z-10"
          style={{ "--i": i, left: `${(i * 37) % 100}%` } as CSSProperties}
        />
      ))}
      {"streak" in moment ? (
        <CelebrationArt streak={moment.streak} />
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
