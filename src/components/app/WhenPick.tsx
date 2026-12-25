import { CalendarDays, ChevronDown, CircleAlert, Clock, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { pill } from "@/components/app/Pickers";
import { ScrollRuler } from "@/components/app/ScrollRuler";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { enableNotifications, getPermission } from "@/lib/notify";
import { formatBefore, reminderTime } from "@/lib/reminders";
import { fromDayKey, toDayKey } from "@/lib/stats";
import { formatClock, uses24Hour } from "@/lib/time-format";
import { cn } from "@/lib/utils";
import {
  hasWhen,
  hhmm,
  initialWhen,
  MAX_REMINDERS,
  momentText,
  quickWhen,
  suggestionsFor,
  whenLabel,
  whenPatch,
  type QuickTime,
  type When,
} from "@/lib/when";

type WhenTask = {
  due_date: string | null;
  due_time?: string | null;
  reminder_at: string | null;
  remind_before: number[];
};

const hourLabel = (h: number) =>
  uses24Hour() ? String(h).padStart(2, "0") : `${h % 12 || 12}${h < 12 ? "a" : "p"}`;
const clockOf = (time: string) => {
  const [h, m] = time.split(":").map(Number) as [number, number];
  return formatClock(new Date(2000, 0, 1, h, m));
};
const dayText = (d: Date) =>
  d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

const chipBase = "h-8 rounded-lg px-2 text-xs transition-colors";
const chipOff = "bg-muted/60 hover:bg-muted";
const chipOn = "bg-primary font-medium text-primary-foreground";

/**
 * One chip for a task's date, time and earlier reminders. The pop-up is small and has two steps:
 * pick a date (Save works without a time), or add a time with two rulers. "Remind me earlier"
 * is a collapsed line at the bottom of the date step.
 */
export function WhenPick({
  task,
  late,
  onSave,
  onClear,
}: {
  task: WhenTask;
  late: boolean;
  onSave: (patch: ReturnType<typeof whenPatch>) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"date" | "time">("date");
  const [early, setEarly] = useState(false);
  const [w, setW] = useState<When>(() => initialWhen(task, new Date()));

  const now = new Date();
  const today = toDayKey(now);
  const saved = hasWhen(task) ? initialWhen(task, now) : null;
  const label = saved ? whenLabel(saved.day, saved.time, today, late) : "Set date";

  // Reminders whose moment has already passed no longer count.
  const offsets = w.offsets.filter((h) => reminderTime(w.day, h, w.time) > now);
  const suggestions = suggestionsFor(w.day, w.time, now);
  const free = suggestions.filter((s) => !offsets.includes(s.hours));

  const setDay = (day: string) => setW((cur) => ({ ...cur, day }));
  const setTime = (time: string | null) => setW((cur) => ({ ...cur, time }));
  const setOffsets = (next: number[]) => setW((cur) => ({ ...cur, offsets: next }));

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      setW(initialWhen(task, new Date()));
      setStep("date");
      setEarly(false);
    }
  }

  function save() {
    const patch = whenPatch({ ...w, offsets }, new Date());
    onSave(patch);
    setOpen(false);
    // A time or an earlier reminder only helps if alerts are allowed.
    if (patch.reminder_at || patch.remind_before.length) {
      void (async () => {
        if ((await getPermission()) === "default") {
          const result = await enableNotifications();
          if (result === "denied")
            toast.error(
              "Notifications are blocked. Allow them in your phone's settings for reminders.",
            );
        }
      })();
    }
  }

  function quick(kind: QuickTime) {
    const q = quickWhen(kind, new Date());
    setW((cur) => ({ ...cur, day: q.day, time: q.time }));
  }

  const [h, m] = (w.time ?? hhmm(now)).split(":").map(Number) as [number, number];
  const setHM = (nh: number, nm: number) =>
    setTime(`${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`);
  const past = w.day < today;
  const summary = `${dayText(fromDayKey(w.day))} · ${w.time ? clockOf(w.time) : "no time"}`;

  const quickDay = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return toDayKey(d);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        className={cn(
          pill,
          late &&
            "border-destructive/50 bg-destructive/10 text-destructive hover:border-destructive",
        )}
      >
        {late ? (
          <CircleAlert className="size-3.5" />
        ) : saved?.time ? (
          <Clock className="size-3.5" />
        ) : (
          <CalendarDays className="size-3.5" />
        )}
        {label}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="pointer-events-auto max-h-[min(34rem,calc(100dvh-7rem))] w-[19.5rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl p-3"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className={cn("text-sm font-medium", past && "text-destructive")}>{summary}</div>
          {saved && (
            <button
              type="button"
              className="text-xs text-muted-foreground hover:text-foreground"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              Clear
            </button>
          )}
        </div>

        {step === "date" ? (
          <>
            <div className="mb-2 grid grid-cols-3 gap-1.5">
              {[
                { l: "Today", d: 0 },
                { l: "Tomorrow", d: 1 },
                { l: "Next week", d: 7 },
              ].map((q) => (
                <button
                  key={q.l}
                  type="button"
                  className={cn(chipBase, quickDay(q.d) === w.day ? chipOn : chipOff)}
                  onClick={() => setDay(quickDay(q.d))}
                >
                  {q.l}
                </button>
              ))}
            </div>
            <Calendar
              mode="single"
              selected={fromDayKey(w.day)}
              defaultMonth={fromDayKey(w.day)}
              onSelect={(d) => d && setDay(toDayKey(d))}
              className="pointer-events-auto w-full p-0 [--cell-size:2rem]"
            />

            <button
              type="button"
              className="mt-2 flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-xs font-medium"
              onClick={() => setEarly((e) => !e)}
              aria-expanded={early}
            >
              <span>Remind me earlier</span>
              <span className="flex items-center gap-1 text-muted-foreground">
                {offsets.length ? `${offsets.length} on` : "off"}
                <ChevronDown
                  className={cn("size-3.5 transition-transform", early && "rotate-180")}
                />
              </span>
            </button>
            {early && (
              <div className="space-y-2">
                {offsets.length === 0 && suggestions.length === 0 && (
                  <p className="px-1 text-xs text-muted-foreground">
                    The due date is too close for earlier reminders.
                  </p>
                )}
                {offsets.map((hours, i) => {
                  const options = suggestions.some((s) => s.hours === hours)
                    ? [...suggestions]
                    : [{ hours, label: formatBefore(hours) }, ...suggestions];
                  return (
                    <div key={hours} className="border-t pt-2">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <b className="font-medium">Reminder {i + 1}</b>
                        <span className="text-muted-foreground">
                          {momentText(reminderTime(w.day, hours, w.time))}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove reminder ${i + 1}`}
                          className="text-muted-foreground hover:text-foreground"
                          onClick={() => setOffsets(offsets.filter((_, n) => n !== i))}
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {options.map((o) => (
                          <button
                            key={o.hours}
                            type="button"
                            disabled={o.hours !== hours && offsets.includes(o.hours)}
                            className={cn(
                              chipBase,
                              "h-7 px-2.5 disabled:opacity-35",
                              o.hours === hours ? chipOn : chipOff,
                            )}
                            onClick={() =>
                              setOffsets(offsets.map((x, n) => (n === i ? o.hours : x)))
                            }
                          >
                            {o.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {offsets.length < MAX_REMINDERS && free.length > 0 && (
                  <button
                    type="button"
                    className="flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-dashed text-xs"
                    onClick={() => setOffsets([...offsets, free[0]!.hours])}
                  >
                    <Plus className="size-3.5" /> Add Reminder {offsets.length + 1}
                  </button>
                )}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                className="h-9 rounded-xl border text-sm"
                onClick={() => {
                  if (!w.time) setTime(hhmm(new Date()));
                  setStep("time");
                }}
              >
                {w.time ? "Change time" : "Add time"}
              </button>
              <button
                type="button"
                className="h-9 rounded-xl bg-primary text-sm font-medium text-primary-foreground"
                onClick={save}
              >
                Save
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mb-2 grid grid-cols-4 gap-1.5">
              {[
                { l: "In 15 min", k: "15" },
                { l: "In 30 min", k: "30" },
                { l: "In 1 hour", k: "60" },
                { l: uses24Hour() ? "Tomorrow 07:00" : "Tomorrow 7am", k: "tomorrow" },
              ].map((q) => (
                <button
                  key={q.k}
                  type="button"
                  className={cn(chipBase, "px-1 text-[11px] leading-tight", chipOff)}
                  onClick={() => quick(q.k as QuickTime)}
                >
                  {q.l}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[10px] text-muted-foreground">Hour</p>
            <ScrollRuler
              compact
              ariaLabel="Hour"
              value={h}
              count={24}
              step={28}
              labelEvery={1}
              format={hourLabel}
              onChange={(nh) => setHM(nh, m)}
            />
            <p className="mt-2 text-[10px] text-muted-foreground">Minute</p>
            <ScrollRuler
              compact
              ariaLabel="Minutes"
              value={m}
              count={60}
              step={12}
              labelEvery={5}
              onChange={(nm) => setHM(h, nm)}
            />
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                className="h-9 rounded-xl border text-sm"
                onClick={() => setStep("date")}
              >
                ‹ Date
              </button>
              <button
                type="button"
                className="h-9 rounded-xl border text-sm"
                onClick={() => {
                  setTime(null);
                  setStep("date");
                }}
              >
                No time
              </button>
              <button
                type="button"
                className="h-9 rounded-xl bg-primary text-sm font-medium text-primary-foreground"
                onClick={save}
              >
                Save
              </button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
