import { AlarmClock, Bell, BellOff, BellRing, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DateTimePick, TimePick } from "@/components/app/Pickers";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { startAlarm, stopAlarm } from "@/lib/chime";
import type { Task } from "@/lib/data";
import { useUpdateTask } from "@/lib/data";
import { enableNotifications, getPermission } from "@/lib/notify";
import { DUE_HOUR, formatBefore, REMIND_PRESET_DAYS, reminderTime } from "@/lib/reminders";
import { fromDayKey } from "@/lib/stats";
import { cn } from "@/lib/utils";

const PRESET_HOURS: number[] = REMIND_PRESET_DAYS.map((d) => d * 24);

export function ReminderCard({ task }: { task: Task }) {
  const update = useUpdateTask();
  const [perm, setPerm] = useState<string>("default");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<"days" | "hours">("days");
  useEffect(() => void getPermission().then(setPerm), []);

  const now = new Date();
  const due = task.kind === "task" ? task.due_date : null;
  const custom = task.remind_before.filter((h) => !PRESET_HOURS.includes(h)).sort((a, b) => b - a);

  function saveAt(iso: string | null) {
    update.mutate({ id: task.id, patch: { reminder_at: iso, reminder_sent: false } });
  }

  function setOffsets(next: number[]) {
    update.mutate({
      id: task.id,
      patch: { remind_before: [...new Set(next)].sort((a, b) => b - a) },
    });
  }

  function toggleOffset(h: number) {
    const on = task.remind_before.includes(h);
    setOffsets(on ? task.remind_before.filter((x) => x !== h) : [...task.remind_before, h]);
    // Turning one back on lets it go off again.
    if (!on && task.reminders_fired.includes(h))
      update.mutate({
        id: task.id,
        patch: { reminders_fired: task.reminders_fired.filter((x) => x !== h) },
      });
  }

  function addCustom() {
    const n = Math.round(Number(amount));
    if (!n || n < 1) return;
    const h = unit === "days" ? Math.min(n, 365) * 24 : Math.min(n, 24 * 365);
    setOffsets([...task.remind_before, h]);
    setAmount("");
    toast.success(`Reminder ${formatBefore(h)} before`);
  }

  async function allow() {
    const r = await enableNotifications();
    setPerm(r);
    if (r === "granted") toast.success("Notifications are on");
    else if (r === "denied") toast.error("Notifications are blocked in your browser settings");
    else if (r === "open-in-new-tab")
      toast("Open Sabrmark in its own tab to turn on alerts", {
        description: "The editor preview can't ask for notification permission.",
      });
    else if (r === "unsupported") toast.error("This browser doesn't support notifications");
  }

  const chip = (h: number, label: string, removable = false) => {
    const on = task.remind_before.includes(h);
    const past = due ? reminderTime(due, h) <= now : false;
    return (
      <button
        key={h}
        type="button"
        aria-pressed={on}
        disabled={past && !on}
        onClick={() => toggleOffset(h)}
        title={past ? "Already passed" : undefined}
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-35",
          on
            ? "border-primary bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
          past && on && "opacity-60",
        )}
      >
        {label}
        {removable && <X className="size-3" />}
      </button>
    );
  };

  return (
    <section className="rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <Bell className="size-4" /> Reminders
      </h2>

      {task.kind === "task" && (
        <div className="mt-3">
          <p className="text-xs font-medium">Before it's due</p>
          {due ? (
            <>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Counting back from{" "}
                {fromDayKey(due).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
                , {DUE_HOUR}:00. Tap to turn on or off.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REMIND_PRESET_DAYS.map((d) => chip(d * 24, `${d}d`))}
                {custom.map((h) => chip(h, formatBefore(h), true))}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCustom()}
                  placeholder="5"
                  aria-label="How long before"
                  className="h-8 w-16 rounded-lg border bg-background px-2 text-sm"
                />
                <span
                  className="inline-flex rounded-full bg-muted p-0.5 text-xs"
                  role="group"
                  aria-label="Days or hours"
                >
                  {(["days", "hours"] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={unit === u}
                      onClick={() => setUnit(u)}
                      className={cn(
                        "rounded-full px-2.5 py-1 font-medium",
                        unit === u ? "bg-card shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {u}
                    </button>
                  ))}
                </span>
                <span className="text-xs text-muted-foreground">before</span>
                <Button size="sm" variant="outline" onClick={addCustom} disabled={!amount}>
                  Add
                </Button>
              </div>
            </>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Give this task a date to get reminders before it's due.
            </p>
          )}
        </div>
      )}

      <div className={cn(task.kind === "task" && "mt-4 border-t pt-3", "mt-3 space-y-2")}>
        {task.kind === "habit" && (
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <TimePick
                value={task.daily_time}
                onChange={(v) =>
                  update.mutate({ id: task.id, patch: { daily_time: v, daily_fired_on: null } })
                }
              />
            </div>
            {task.daily_time && (
              <button
                aria-label="Clear daily reminder"
                onClick={() => update.mutate({ id: task.id, patch: { daily_time: null } })}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <DateTimePick value={task.reminder_at} onChange={saveAt} />
          </div>
          {task.reminder_at && (
            <button
              aria-label="Clear reminder"
              onClick={() => saveAt(null)}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { l: "In 15 min", m: 15 },
            { l: "In 1 hour", m: 60 },
            { l: "Tomorrow 9am", m: -1 },
          ].map((q) => (
            <button
              key={q.l}
              onClick={() => {
                const d = q.m > 0 ? new Date(Date.now() + q.m * 60000) : new Date();
                if (q.m < 0) {
                  d.setDate(d.getDate() + 1);
                  d.setHours(9, 0, 0, 0);
                }
                saveAt(d.toISOString());
              }}
              className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              {q.l}
            </button>
          ))}
        </div>
        {task.reminder_sent && task.reminder_at && (
          <p className="text-xs text-muted-foreground">This reminder already went off.</p>
        )}
      </div>

      <label className="mt-3 flex items-center gap-3 rounded-xl border p-3">
        <AlarmClock
          className={cn("size-5 shrink-0", task.alarm ? "text-primary" : "text-muted-foreground")}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Urgent alarm</span>
          <span className="block text-xs text-muted-foreground">
            A soft chime with each reminder until you stop it.
          </span>
        </span>
        {task.alarm && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              startAlarm();
              window.setTimeout(stopAlarm, 2500);
            }}
            className="text-xs font-medium text-primary"
          >
            Test
          </button>
        )}
        <Switch
          checked={task.alarm}
          onCheckedChange={(v) => update.mutate({ id: task.id, patch: { alarm: v } })}
          aria-label="Urgent alarm"
        />
      </label>

      <div className="mt-3 flex items-center gap-2 rounded-lg bg-muted/60 p-2.5 text-xs text-muted-foreground">
        {perm === "granted" ? (
          <>
            <BellRing className="size-4 text-primary" /> Notifications on — alerts show in your
            notification bar or desktop pop-ups while Sabrmark is open or in the background.
          </>
        ) : perm === "denied" ? (
          <>
            <BellOff className="size-4" /> Notifications are blocked. Allow them in your browser
            settings.
          </>
        ) : (
          <>
            <span className="flex-1">Get a phone or desktop alert when it's time.</span>
            <Button size="sm" variant="outline" onClick={allow}>
              Allow alerts
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
