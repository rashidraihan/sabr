// First-open tour: the screen dims, the current tab lights up, one or two lines explain it.
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Check, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";
import { TOUR_DONE } from "@/components/app/Announcements";

export const START_TOUR = "sabr:start-tour";
const SEEN = "sabr:toured";

const STEPS = [
  {
    to: "/today",
    title: "Today",
    text: "Swipe a row right to finish it, left to delete. Hold it to move it up or down.",
  },
  {
    to: "/habits",
    title: "Habits",
    text: "Up to 3 at a time. Say what you did to check in, and climb from Iron to Radiant.",
  },
  { to: "/calendar", title: "Calendar", text: "Look back at any day, or plan a task ahead." },
  { to: "/streaks", title: "Streaks", text: "Finish something each day and watch it fill up." },
  {
    to: "/stats",
    title: "Profile",
    text: "Your progress, backup and settings. You can replay this tour here.",
  },
  {
    to: "/today",
    title: "You’re ready",
    text: "Sabr means patience. Start with one small thing today.",
  },
] as const;

const seen = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return true;
  }
};

export function Tour() {
  const [step, setStep] = useState<number | null>(() => (seen() ? null : 0));
  const [spot, setSpot] = useState<DOMRect | null>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener(START_TOUR, start);
    return () => window.removeEventListener(START_TOUR, start);
  }, []);

  const current = step === null ? null : STEPS[step]!;
  const last = step === STEPS.length - 1;

  useEffect(() => {
    if (current) void navigate({ to: current.to });
  }, [current, navigate]);

  // Light up the visible tab for this step (bottom bar on phones, top bar on wide screens).
  useLayoutEffect(() => {
    if (!current || last) return setSpot(null);
    const place = () => {
      const tab = [...document.querySelectorAll<HTMLElement>(`nav a[href$="${current.to}"]`)].find(
        (a) => a.offsetWidth > 0,
      );
      setSpot(tab?.getBoundingClientRect() ?? null);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [current, last, pathname]);

  if (!current || step === null) return null;

  const finish = () => {
    try {
      localStorage.setItem(SEEN, "1");
    } catch {
      /* shows again next time */
    }
    setStep(null);
    window.dispatchEvent(new Event(TOUR_DONE));
    void navigate({ to: "/today" });
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="App tour" className="fixed inset-0 z-40">
      {spot ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-2xl outline outline-[3px] outline-primary transition-all duration-300"
          style={{
            left: spot.left,
            top: spot.top,
            width: spot.width,
            height: spot.height,
            boxShadow: "0 0 0 200vmax rgb(0 0 0 / 0.74)",
          }}
        />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 bg-black/75" />
      )}
      <div className="absolute inset-x-4 bottom-24 mx-auto max-w-sm rounded-3xl border bg-card p-5 text-card-foreground">
        <h2 className="text-xl font-semibold">{current.title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{current.text}</p>
        {step === 0 && (
          <ul aria-hidden="true" className="nudge mt-3 overflow-hidden rounded-xl border">
            <li className="relative">
              <div className="swipe-under absolute inset-0 flex items-center justify-between px-4 text-white">
                <Check className="size-5" />
                <Trash2 className="size-5" />
              </div>
              <div className="relative bg-card px-4 py-3 text-sm">Water the plants</div>
            </li>
          </ul>
        )}
        <div className="mt-4 flex items-center gap-2">
          <span className="flex flex-1 gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((s, i) => (
              <i
                key={s.title}
                className={`size-1.5 rounded-full ${i === step ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </span>
          {!last && (
            <button type="button" className="min-h-11 px-2 text-sm" onClick={finish}>
              Skip
            </button>
          )}
          {step > 0 && (
            <button
              type="button"
              className="min-h-11 rounded-full border px-4 text-sm"
              onClick={() => setStep(step - 1)}
            >
              Back
            </button>
          )}
          <button
            type="button"
            autoFocus
            className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            onClick={() => (last ? finish() : setStep(step + 1))}
          >
            {last ? "Start" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
