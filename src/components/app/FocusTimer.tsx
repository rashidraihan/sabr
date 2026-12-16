import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Save,
  Square,
  Sun,
  SunDim,
  Timer,
  Watch,
} from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLogTime } from "@/lib/data";
import { showNotification } from "@/lib/notify";
import { formatClock } from "@/lib/stats";
import { cn } from "@/lib/utils";

type Focus = {
  mode: "stopwatch" | "timer";
  running: boolean;
  anchor: number | null; // ms when the current run started
  banked: number; // seconds from paused runs
  sessionStart: string | null;
  target: number; // countdown length, seconds
};

const PRESETS = [5, 15, 25, 45, 60];
const fresh = (mode: Focus["mode"], target = 25 * 60): Focus => ({
  mode,
  running: false,
  anchor: null,
  banked: 0,
  sessionStart: null,
  target,
});
const keyFor = (taskId: string) => `daymark-focus-${taskId}`;

function elapsedOf(f: Focus, now: number) {
  return f.banked + (f.running && f.anchor ? (now - f.anchor) / 1000 : 0);
}

export function FocusTimer({ taskId, taskTitle }: { taskId: string; taskTitle: string }) {
  const [f, setF] = useState<Focus>(() => fresh("stopwatch"));
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);
  const logTime = useLogTime();
  const finishing = useRef(false);
  const [max, setMax] = useState(false);
  const [awake, setAwake] = useState(true);
  const lock = useRef<WakeLockSentinel | null>(null);

  // Keep the screen on while the focus screen is open (when the user wants it).
  useEffect(() => {
    if (!max || !awake || !("wakeLock" in navigator)) return;
    let gone = false;
    const get = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (gone) void l.release();
        else lock.current = l;
      } catch {
        /* not allowed right now */
      }
    };
    void get();
    const again = () => document.visibilityState === "visible" && void get();
    document.addEventListener("visibilitychange", again);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", again);
      void lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, [max, awake]);

  // Load the icon early so the first pop-up shows it.
  useEffect(() => {
    new Image().src = "/icons/icon-192.png";
  }, []);
  const popup = (on: boolean) =>
    toast(on ? "Screen stays on" : "Screen is turned off", {
      id: "focus-awake",
      icon: <img src="/icons/icon-192.png" alt="" className="size-5 rounded-md" />,
      duration: 1800,
    });
  const openMax = () => {
    setMax(true);
    void document.documentElement.requestFullscreen?.().catch(() => {});
    if (awake) popup(true);
  };
  const closeMax = () => {
    setMax(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };
  const toggleAwake = () => {
    if (!("wakeLock" in navigator)) {
      toast("This browser can't keep the screen on");
      return;
    }
    const next = !awake;
    setAwake(next);
    popup(next);
  };
  useEffect(() => {
    if (!max) return;
    const onFs = () => !document.fullscreenElement && setMax(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMax(false);
    document.addEventListener("fullscreenchange", onFs);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      window.removeEventListener("keydown", onKey);
    };
  }, [max]);

  // Restore a running session so it survives navigation and reloads.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(keyFor(taskId));
      if (raw) setF(JSON.parse(raw) as Focus);
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, [taskId]);

  useEffect(() => {
    if (!loaded) return;
    if (f.banked === 0 && !f.running) localStorage.removeItem(keyFor(taskId));
    else localStorage.setItem(keyFor(taskId), JSON.stringify(f));
  }, [f, loaded, taskId]);

  useEffect(() => {
    if (!f.running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [f.running]);

  const elapsed = elapsedOf(f, now);
  const remaining = Math.max(0, f.target - elapsed);

  async function log(seconds: number, source: Focus["mode"], start: string | null) {
    if (seconds < 1) return;
    try {
      await logTime.mutateAsync({
        taskId,
        source,
        startedAt: start ? new Date(start) : new Date(Date.now() - seconds * 1000),
        seconds,
      });
      toast.success(`Logged ${formatClock(seconds)} to this task`);
    } catch {
      toast.error("Couldn't save that session");
    }
  }

  // Countdown finished.
  useEffect(() => {
    if (f.mode !== "timer" || !f.running || remaining > 0 || finishing.current) return;
    finishing.current = true;
    const total = f.target;
    const start = f.sessionStart;
    setF(fresh("timer", f.target));
    void log(total, "timer", start).finally(() => {
      finishing.current = false;
    });
    void showNotification(
      "Time's up",
      `${Math.round(total / 60)} min focus on “${taskTitle}” logged`,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, f.running, f.mode]);

  const start = () =>
    setF((p) => ({
      ...p,
      running: true,
      anchor: Date.now(),
      sessionStart: p.sessionStart ?? new Date().toISOString(),
    }));
  const pause = () =>
    setF((p) => ({ ...p, running: false, anchor: null, banked: elapsedOf(p, Date.now()) }));
  const reset = () => setF((p) => fresh(p.mode, p.target));
  const saveSession = () => {
    const secs = elapsedOf(f, Date.now());
    const s = f.sessionStart;
    const mode = f.mode;
    setF(fresh(f.mode, f.target));
    void log(secs, mode, s);
  };
  const switchMode = (mode: Focus["mode"]) => {
    if (f.running || f.banked > 0) {
      toast("Save or reset the current session first");
      return;
    }
    setF(fresh(mode, f.target));
  };

  const active = f.running || f.banked > 0;
  const display = f.mode === "stopwatch" ? elapsed : remaining;
  const progress = f.mode === "timer" ? 1 - remaining / f.target : 0;

  const controls = (
    <>
      <div className="flex items-center justify-center gap-2">
        {active && (
          <button
            onClick={reset}
            aria-label="Reset"
            className="grid size-11 place-items-center rounded-full border text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-4" />
          </button>
        )}
        <button
          onClick={f.running ? pause : start}
          className="inline-flex h-12 min-w-32 items-center justify-center gap-2 rounded-full bg-primary px-6 font-medium text-primary-foreground shadow-sm transition-transform active:scale-95"
        >
          {f.running ? (
            <>
              <Pause className="size-4" fill="currentColor" /> Pause
            </>
          ) : (
            <>
              <Play className="size-4" fill="currentColor" /> {active ? "Resume" : "Start"}
            </>
          )}
        </button>
        {active && (
          <button
            onClick={saveSession}
            aria-label={f.mode === "timer" ? "Stop and log" : "Save session"}
            className="grid size-11 place-items-center rounded-full border text-muted-foreground hover:text-foreground"
          >
            {f.mode === "timer" ? <Square className="size-4" /> : <Save className="size-4" />}
          </button>
        )}
      </div>
      {active && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {f.mode === "timer"
            ? "Stop early to log time so far."
            : "Save to log this session to the task."}
        </p>
      )}
    </>
  );

  return (
    <>
      <section className="rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            Focus
            <button
              onClick={openMax}
              aria-label="Full screen focus"
              className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Maximize2 className="size-3.5" />
            </button>
          </h2>
          <div className="inline-flex rounded-full bg-muted p-0.5 text-xs" role="tablist">
            {(["stopwatch", "timer"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={f.mode === m}
                onClick={() => switchMode(m)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium",
                  f.mode === m ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
              >
                {m === "stopwatch" ? <Watch className="size-3" /> : <Timer className="size-3" />}
                {m === "stopwatch" ? "Stopwatch" : "Timer"}
              </button>
            ))}
          </div>
        </div>

        <div className="relative my-5 text-center">
          <div
            className={cn(
              "font-mono text-5xl font-medium tracking-tight tabular sm:text-6xl",
              f.running && "text-primary",
            )}
            aria-live="off"
          >
            {formatClock(display)}
          </div>
          {f.mode === "timer" && (
            <div className="mx-auto mt-3 h-1 max-w-56 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-[width]"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          )}
        </div>

        {f.mode === "timer" && !active && (
          <div className="mb-4 flex flex-wrap justify-center gap-1.5">
            {PRESETS.map((m) => (
              <button
                key={m}
                onClick={() => setF((p) => ({ ...p, target: m * 60 }))}
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-xs tabular",
                  f.target === m * 60
                    ? "border-primary bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m}m
              </button>
            ))}
          </div>
        )}

        {controls}
      </section>
      {max &&
        createPortal(
          <div
            role="dialog"
            aria-label="Focus screen"
            className="focus-screen dark fixed inset-0 z-[100] flex flex-col bg-black text-white"
          >
            <div className="flex items-center justify-end p-4">
              <button
                onClick={closeMax}
                aria-label="Exit full screen"
                className="grid size-11 place-items-center rounded-full bg-white/5 text-white/70 hover:bg-white/10"
              >
                <Minimize2 className="size-5" />
              </button>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="max-w-full truncate text-sm text-white/50">{taskTitle}</p>
              <div
                className={cn(
                  "font-mono text-[22vw] font-light leading-none tracking-tight tabular sm:text-[9rem]",
                  f.running ? "text-white" : "text-white/60",
                )}
              >
                {formatClock(display)}
              </div>
              {f.mode === "timer" && (
                <>
                  <p className="text-sm text-white/40">Total {Math.round(f.target / 60)} minutes</p>
                  <div className="mt-2 h-0.5 w-56 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-primary transition-[width]"
                      style={{ width: `${progress * 100}%` }}
                    />
                  </div>
                </>
              )}
              <button
                onClick={toggleAwake}
                aria-label={
                  awake
                    ? "Screen stays on — tap to let it turn off"
                    : "Screen is turned off — tap to keep it on"
                }
                aria-pressed={awake}
                className={cn(
                  "mt-4 grid size-11 place-items-center rounded-full bg-white/5 transition-colors hover:bg-white/10",
                  awake ? "text-amber-300" : "text-white/40",
                )}
              >
                {awake ? <Sun className="size-5" /> : <SunDim className="size-5" />}
              </button>
            </div>
            <div className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">{controls}</div>
          </div>,
          document.body,
        )}
    </>
  );
}
