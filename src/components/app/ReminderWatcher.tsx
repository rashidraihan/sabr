import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { completionsQuery, tasksQuery, useUpdateTask, type Task } from "@/lib/data";
import { useCheckIn } from "@/hooks/use-check-in";
import { readDB } from "@/lib/store";
import { isNativeApp, syncNativeReminders, takeStickyDone } from "@/lib/native-notify";
import { whenAppReady } from "@/lib/app-ready";
import { showNotification } from "@/lib/notify";
import { dailyDue, dueOffsets, formatBefore, missedDays, reminderTime } from "@/lib/reminders";
import { fromDayKey, toDayKey } from "@/lib/stats";

const DAY_MS = 24 * 3600 * 1000;

function alert(t: Task, body: string) {
  const url = `/tasks/${t.id}`;
  // In the Android app the system notification was already scheduled natively.
  if (!isNativeApp()) void showNotification(t.title, body, url);
  whenAppReady(() => toast(t.title, { description: body }));
}

/** Fires due reminders while the app is open (including background tabs). */
export function ReminderWatcher() {
  const { data: tasks } = useQuery(tasksQuery);
  const { data: completions } = useQuery(completionsQuery);
  const update = useUpdateTask();
  const fired = useRef(new Set<string>());
  const checkIn = useCheckIn();
  const checkInRef = useRef(checkIn);
  checkInRef.current = checkIn;

  // "Check in" / "Done" tapped on a sticky notification. Habits still ask for the voice note.
  useEffect(() => {
    const take = () =>
      void takeStickyDone().then((taskId) => {
        if (!taskId) return;
        const day = toDayKey(new Date());
        const done = readDB().completions.some(
          (c) => c.task_id === taskId && c.completed_on === day,
        );
        if (!done) checkInRef.current(taskId, day, true);
      });
    take();
    document.addEventListener("visibilitychange", take);
    return () => document.removeEventListener("visibilitychange", take);
  }, []);

  useEffect(() => {
    if (!tasks || !completions) return;
    // Android app: (re)schedule every upcoming reminder on open and on any change.
    void syncNativeReminders(tasks, completions);
    const check = () => {
      const now = new Date();
      const today = toDayKey(now);
      const everDone = new Set(completions.map((c) => c.task_id));
      const doneToday = new Set(
        completions.filter((c) => c.completed_on === today).map((c) => c.task_id),
      );
      for (const t of tasks) {
        // 1. Reminder at a set time.
        if (t.reminder_at && !t.reminder_sent && !fired.current.has(t.id)) {
          const at = new Date(t.reminder_at).getTime();
          if (at <= now.getTime()) {
            fired.current.add(t.id);
            if (now.getTime() - at < DAY_MS) alert(t, "Reminder");
            update.mutate({ id: t.id, patch: { reminder_sent: true } });
          }
        }

        // 2. Habits: every day at a set time, until checked in.
        if (t.kind === "habit") {
          const key = `${t.id}:daily:${today}`;
          if (
            !fired.current.has(key) &&
            dailyDue(t, today, now, doneToday.has(t.id) || !!t.rest_days?.includes(today))
          ) {
            fired.current.add(key);
            alert(t, "Daily check-in");
            update.mutate({ id: t.id, patch: { daily_fired_on: today } });
          }
          continue;
        }
        if (!t.due_date || everDone.has(t.id)) continue;

        // 3. Missed tasks: a nudge once a day from 9:00 until done or deleted.
        const late = missedDays(t.due_date, today);
        const lateKey = `${t.id}:missed:${today}`;
        if (
          late > 0 &&
          now.getHours() >= 9 &&
          t.daily_fired_on !== today &&
          !fired.current.has(lateKey)
        ) {
          fired.current.add(lateKey);
          alert(t, `Missed · ${late} day${late === 1 ? "" : "s"} overdue`);
          update.mutate({ id: t.id, patch: { daily_fired_on: today } });
        }

        // 4. Reminders before the due date.
        const due = dueOffsets(t, now);
        const key = `${t.id}:${due.join(",")}`;
        if (due.length === 0 || fired.current.has(key)) continue;
        fired.current.add(key);
        // Several may be due after the app was closed for a while: show only the latest one.
        const closest = Math.min(...due);
        if (now.getTime() - reminderTime(t.due_date, closest, t.due_time).getTime() < DAY_MS) {
          const date = fromDayKey(t.due_date).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          });
          alert(t, `Due in ${formatBefore(closest)} · ${date}`);
        }
        update.mutate({ id: t.id, patch: { reminders_fired: [...t.reminders_fired, ...due] } });
      }
    };
    check();
    const id = window.setInterval(check, 15000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, completions]);

  return null;
}
