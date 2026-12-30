// One pop-up at a time: the New Year recap (1–7 January), then your own messages.
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useToday } from "@/hooks/use-today";
import { greeting, pickAnnouncement, yearRecap, type Announcement } from "@/lib/announcements";
import { completionsQuery, tasksQuery } from "@/lib/data";

export const TOUR_DONE = "sabr:tour-done";
/** Edit this file on GitHub to send a message; no new app build needed. */
const FEED = "https://raw.githubusercontent.com/rashidraihan/sabr/main/announcements.json";
const SEEN = "sabr:seen-messages";

const readSeen = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(SEEN) ?? "[]") as string[];
  } catch {
    return [];
  }
};

const toured = () => {
  try {
    return localStorage.getItem("sabr:toured") === "1";
  } catch {
    return false;
  }
};

export function Announcements() {
  const today = useToday();
  const { data: tasks } = useSuspenseQuery(tasksQuery);
  const { data: completions } = useSuspenseQuery(completionsQuery);
  const [ready, setReady] = useState(toured);
  const [seen, setSeen] = useState(readSeen);
  const [feed, setFeed] = useState<unknown>(null);

  useEffect(() => {
    const done = () => setReady(true);
    window.addEventListener(TOUR_DONE, done);
    return () => window.removeEventListener(TOUR_DONE, done);
  }, []);

  // Offline or missing file: simply no message.
  useEffect(() => {
    const stop = new AbortController();
    fetch(FEED, { cache: "no-store", signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setFeed)
      .catch(() => {});
    return () => stop.abort();
  }, [today]);

  const close = (id: string) => {
    const next = [...seen, id];
    setSeen(next);
    try {
      localStorage.setItem(SEEN, JSON.stringify(next));
    } catch {
      /* shows again next time */
    }
  };

  if (!ready) return null;

  const year = Number(today.slice(0, 4));
  const newYearId = `new-year-${year}`;
  if (today.slice(5, 7) === "01" && Number(today.slice(8)) <= 7 && !seen.includes(newYearId)) {
    const recap = yearRecap(tasks, completions, year - 1);
    return (
      <Popup fireworks onClose={() => close(newYearId)} action={`Claim your first win of ${year}`}>
        <p className="text-sm opacity-70">{greeting(new Date().getHours())}</p>
        <h2 className="font-party text-4xl">Happy New Year {year}</h2>
        {recap.checkIns > 0 && (
          <>
            <p className="mt-2 text-sm font-semibold uppercase tracking-widest opacity-70">
              Your {year - 1}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Stat value={recap.checkIns} label="check-ins" />
              <Stat value={recap.bestStreak} label="best streak" />
            </div>
            {recap.topHabit && <p className="text-sm">Top habit: {recap.topHabit}</p>}
          </>
        )}
      </Popup>
    );
  }

  const message: Announcement | null = pickAnnouncement(feed, today, new Set(seen));
  if (!message) return null;
  return (
    <Popup onClose={() => close(message.id)} action="Got it">
      {message.emoji && <p className="emoji-pop text-6xl">{message.emoji}</p>}
      <h2 className="font-party text-3xl">{message.title}</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed">{message.message}</p>
      {message.link && (
        <a
          href={message.link.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-semibold underline"
        >
          {message.link.label}
        </a>
      )}
    </Popup>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3">
      <b className="font-party block text-4xl">{value}</b>
      <span className="text-xs opacity-70">{label}</span>
    </div>
  );
}

function Popup({
  children,
  action,
  onClose,
  fireworks,
}: {
  children: ReactNode;
  action: string;
  onClose: () => void;
  fireworks?: boolean;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Message"
      className="fixed inset-0 z-[45] flex items-center justify-center overflow-hidden bg-black p-6 text-center text-white"
    >
      {fireworks &&
        Array.from({ length: 48 }, (_, i) => (
          <i
            key={i}
            aria-hidden="true"
            className="firework"
            style={
              {
                left: `${[22, 76, 50][i % 3]}%`,
                top: `${[18, 24, 84][i % 3]}%`,
                "--a": `${Math.floor(i / 3) * 22.5}deg`,
                "--d": `${(i % 3) * 0.45}s`,
                "--c": ["#ffd15c", "#ff5a7a", "#4be3a4"][i % 3],
              } as CSSProperties
            }
          />
        ))}
      <div className="celebrate relative flex w-full max-w-sm flex-col gap-3">
        {children}
        <button
          type="button"
          onClick={onClose}
          className="mt-3 min-h-12 rounded-full bg-white px-5 font-semibold text-black"
        >
          {action}
        </button>
      </div>
    </div>
  );
}
