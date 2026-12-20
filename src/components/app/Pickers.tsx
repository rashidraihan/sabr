import { CalendarDays, Check, ChevronDown, Clock, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { fromDayKey, toDayKey } from "@/lib/stats";
import { formatClock, timeOpts, uses24Hour } from "@/lib/time-format";
import { cn } from "@/lib/utils";

const pill =
  "inline-flex h-8 items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-medium transition-colors hover:border-primary/60 data-[state=open]:border-primary";

/** A friendly option list in place of the phone's plain dropdown. */
export function OptionPick<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string; dot?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={pill} aria-label={label}>
        {cur?.dot && <span className={cn("size-2 rounded-full", cur.dot)} />}
        {cur?.label ?? label}
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-48 rounded-2xl p-1.5">
        {options.map((o) => (
          <button
            key={o.id}
            onClick={() => {
              onChange(o.id);
              setOpen(false);
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-muted",
              o.id === value && "bg-muted font-medium",
            )}
          >
            {o.dot && <span className={cn("size-2.5 rounded-full", o.dot)} />}
            <span className="flex-1 text-left">{o.label}</span>
            {o.id === value && <Check className="size-4 text-primary" />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function CalendarBox({
  day,
  onPick,
  footer,
}: {
  day: string | null;
  onPick: (d: string) => void;
  footer?: ReactNode;
}) {
  const sel = day ? fromDayKey(day) : undefined;
  return (
    <>
      <Calendar
        mode="single"
        selected={sel}
        {...(sel ? { defaultMonth: sel } : {})}
        onSelect={(d) => d && onPick(toDayKey(d))}
        className="pointer-events-auto rounded-2xl p-2 [--cell-size:2.4rem]"
      />
      {footer}
    </>
  );
}

const dayLabel = (d: string) =>
  fromDayKey(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** Date picker for a task's date. */
export function DatePick({
  value,
  onChange,
  placeholder = "Set date",
}: {
  value: string | null;
  onChange: (d: string | null) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = toDayKey(new Date());
  const tomorrow = toDayKey(new Date(Date.now() + 86400000));
  return (
    <span className="inline-flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className={pill} aria-label="Due date">
          <CalendarDays className="size-3.5 text-primary" />
          {value ? dayLabel(value) : placeholder}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto rounded-2xl p-1">
          <div className="flex gap-1.5 px-2 pt-2">
            {[
              { l: "Today", d: today },
              { l: "Tomorrow", d: tomorrow },
            ].map((q) => (
              <button
                key={q.l}
                onClick={() => {
                  onChange(q.d);
                  setOpen(false);
                }}
                className="rounded-full bg-muted px-3 py-1 text-xs font-medium hover:bg-accent"
              >
                {q.l}
              </button>
            ))}
          </div>
          <CalendarBox
            day={value}
            onPick={(d) => {
              onChange(d);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {value && (
        <button
          aria-label="Clear due date"
          onClick={() => onChange(null)}
          className="text-muted-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </span>
  );
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const pad = (n: number) => String(n).padStart(2, "0");

/** Hour / minute / AM-PM tap grid. Value is "HH:MM" (24h). */
export function TimeGrid({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h24, m] = value.split(":").map(Number) as [number, number];
  if (uses24Hour()) {
    const cell24 = (on: boolean) =>
      cn(
        "h-8 rounded-lg font-mono text-xs tabular transition-colors",
        on ? "bg-primary text-primary-foreground" : "bg-muted/60 hover:bg-muted",
      );
    return (
      <div className="space-y-2 p-2">
        <div className="grid grid-cols-6 gap-1">
          {HOURS_24.map((h) => (
            <button
              key={h}
              className={cell24(h === h24)}
              onClick={() => onChange(`${pad(h)}:${pad(m)}`)}
            >
              {pad(h)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-6 gap-1">
          {MINUTES.map((x) => (
            <button
              key={x}
              className={cell24(x === m)}
              onClick={() => onChange(`${pad(h24)}:${pad(x)}`)}
            >
              :{pad(x)}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const pm = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const set = (h: number, min: number, p: boolean) =>
    onChange(`${pad((h % 12) + (p ? 12 : 0))}:${pad(min)}`);
  const cell = (on: boolean) =>
    cn(
      "h-8 rounded-lg font-mono text-xs tabular transition-colors",
      on ? "bg-primary text-primary-foreground" : "bg-muted/60 hover:bg-muted",
    );
  return (
    <div className="space-y-2 p-2">
      <div className="grid grid-cols-6 gap-1">
        {HOURS.map((h) => (
          <button key={h} className={cell(h === h12)} onClick={() => set(h, m, pm)}>
            {h}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {MINUTES.map((x) => (
          <button key={x} className={cell(x === m)} onClick={() => set(h12, x, pm)}>
            :{pad(x)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-1">
        {["AM", "PM"].map((p) => (
          <button
            key={p}
            className={cell((p === "PM") === pm)}
            onClick={() => set(h12, m, p === "PM")}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export const formatTime = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 0, m ?? 0, 0, 0);
  return formatClock(d);
};

/** Date + time picker; value is an ISO string or null. */
export function DateTimePick({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (iso: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const d = value ? new Date(value) : null;
  const [day, setDay] = useState<string>(toDayKey(d ?? new Date()));
  const [time, setTime] = useState<string>(
    d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : "09:00",
  );
  const save = () => {
    const [h, m] = time.split(":").map(Number);
    const at = fromDayKey(day);
    at.setHours(h ?? 9, m ?? 0, 0, 0);
    onChange(at.toISOString());
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o && d) {
          setDay(toDayKey(d));
          setTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
        }
      }}
    >
      <PopoverTrigger
        aria-label="Reminder time"
        className="flex h-11 w-full items-center gap-2 rounded-xl border bg-background px-3 text-sm transition-colors hover:border-primary/60 data-[state=open]:border-primary"
      >
        <Clock className="size-4 text-primary" />
        {d ? (
          <span className="font-medium">
            {d.toLocaleString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
              ...timeOpts(),
            })}
          </span>
        ) : (
          <span className="text-muted-foreground">Pick a day and time</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[19rem] rounded-2xl p-1">
        <CalendarBox day={day} onPick={setDay} />
        <div className="border-t">
          <TimeGrid value={time} onChange={setTime} />
        </div>
        <button
          onClick={save}
          className="m-2 mt-0 h-10 w-[calc(100%-1rem)] rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
        >
          Set {dayLabel(day)}, {formatTime(time)}
        </button>
      </PopoverContent>
    </Popover>
  );
}

/** Time-only picker (habits: every day at). */
export function TimePick({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(value ?? "08:00");
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), o && setTime(value ?? "08:00"))}>
      <PopoverTrigger
        aria-label="Daily reminder time"
        className="flex h-11 w-full items-center gap-2 rounded-xl border bg-background px-3 text-sm transition-colors hover:border-primary/60 data-[state=open]:border-primary"
      >
        <Clock className="size-4 text-primary" />
        {value ? (
          <span className="font-medium">Every day at {formatTime(value)}</span>
        ) : (
          <span className="text-muted-foreground">Pick a daily time</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[19rem] rounded-2xl p-1">
        <TimeGrid value={time} onChange={setTime} />
        <button
          onClick={() => {
            onChange(time);
            setOpen(false);
          }}
          className="m-2 mt-0 h-10 w-[calc(100%-1rem)] rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
        >
          Every day at {formatTime(time)}
        </button>
      </PopoverContent>
    </Popover>
  );
}
