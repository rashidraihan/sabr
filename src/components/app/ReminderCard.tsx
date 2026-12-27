import { Bell, BellOff, BellRing, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DateTimePick, formatTime as clock, TimePick } from "@/components/app/Pickers";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { isNativeApp } from "@/lib/native-notify";
import { useUpdateTask, type Task } from "@/lib/data";
import {
  enableNotifications,
  getPermission,
  inFrame,
  notificationsSupported,
  showNotification,
} from "@/lib/notify";
import { tomorrowMorning } from "@/lib/reminders";
import { uses24Hour } from "@/lib/time-format";
import { cn } from "@/lib/utils";

/** A habit's reminders: a daily time, and an optional one-off day and time. Tasks use the date chip. */
export function ReminderCard({ task }: { task: Task }) {
  const update = useUpdateTask();
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("unsupported");
  useEffect(() => {
    void getPermission().then(setPerm);
  }, []);

  const at = task.reminder_at ? new Date(task.reminder_at) : null;
  const saveAt = (iso: string | null) =>
    update.mutate({ id: task.id, patch: { reminder_at: iso, reminder_sent: false } });

  async function enable() {
    const result = await enableNotifications();
    if (result === "open-in-new-tab") {
      toast.error(
        "Open the app in its own tab to allow alerts (they can't be asked inside the editor preview).",
      );
      return;
    }
    setPerm(result);
    if (result === "granted") toast.success("Alerts are on");
    else if (result === "denied")
      toast.error("Alerts are blocked. Allow them in your browser or phone settings.");
  }

  return (
    <section className="mt-4 rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        {perm === "granted" ? <BellRing className="size-4" /> : <Bell className="size-4" />}{" "}
        Reminder
      </h2>

      <div className="mt-3 space-y-2">
        <div className="space-y-2 rounded-xl border p-3">
          <div>
            <div className="text-sm">Every day at</div>
            <div className="text-xs text-muted-foreground">
              A daily check-in alert, even when a day was missed.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <TimePick
              value={task.daily_time}
              onChange={(t) => update.mutate({ id: task.id, patch: { daily_time: t } })}
            />
            {task.daily_time && (
              <button
                aria-label="Remove daily reminder"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => update.mutate({ id: task.id, patch: { daily_time: null } })}
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {isNativeApp() && !task.finished_at && (
        <label className="mt-3 flex items-center justify-between gap-3 rounded-xl border p-3">
          <span>
            <span className="block text-sm">Sticky reminder</span>
            <span className="block text-xs text-muted-foreground">
              Every hour, {clock("08:00")} to {clock("22:00")}, until you check in.
            </span>
          </span>
          <Switch
            checked={!!task.sticky}
            onCheckedChange={(sticky) => {
              update.mutate({ id: task.id, patch: { sticky } });
              if (sticky && perm !== "granted") void enable();
            }}
          />
        </label>
      )}

      <div className="mt-3">
        <DateTimePick value={task.reminder_at} onChange={saveAt} />
        {at && (
          <button
            className="mt-2 text-xs text-muted-foreground underline"
            onClick={() => saveAt(null)}
          >
            Remove one-off reminder
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {[
          { l: "In 15 min", m: 15 },
          { l: "In 30 min", m: 30 },
          { l: "In 1 hour", m: 60 },
          { l: `Tomorrow ${uses24Hour() ? "07:00" : "7am"}`, m: -1 },
        ].map((q) => (
          <button
            key={q.l}
            className="rounded-full border px-3 py-1 text-xs hover:border-primary/60"
            onClick={() =>
              saveAt(
                (q.m > 0 ? new Date(Date.now() + q.m * 60000) : tomorrowMorning()).toISOString(),
              )
            }
          >
            {q.l}
          </button>
        ))}
      </div>

      {perm !== "granted" && (
        <div
          className={cn(
            "mt-3 flex items-center gap-2 rounded-lg bg-muted/60 p-2.5 text-xs text-muted-foreground",
          )}
        >
          <BellOff className="size-4 shrink-0" />
          <span className="flex-1">
            {perm === "unsupported" || !notificationsSupported()
              ? "Alerts show inside the app while it's open."
              : perm === "denied"
                ? "Alerts are blocked in settings. They still show inside the app."
                : inFrame()
                  ? "Alerts need the app open in its own tab."
                  : "Notifications are off. Allow them to get alerts when the app is closed."}
          </span>
          {perm === "default" && (
            <Button size="sm" variant="outline" onClick={enable}>
              Allow
            </Button>
          )}
        </div>
      )}
      {perm === "granted" && (
        <button
          className="mt-3 text-xs text-muted-foreground underline"
          onClick={() => void showNotification(task.title, "This is how your reminders look.")}
        >
          Send a test alert
        </button>
      )}
    </section>
  );
}
