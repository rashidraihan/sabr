import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { completionsQuery, tasksQuery, useUpdateTask, type Task } from "@/lib/data";
import { isNativeApp } from "@/lib/native-notify";
import { enableNotifications } from "@/lib/notify";
import { STICKY_FROM, STICKY_TO } from "@/lib/reminders";
import { activeSticky, clockText, MAX_STICKY } from "@/lib/sticky";

const hour = (h: number) => clockText(`${String(h).padStart(2, "0")}:00`);

/** Hourly pinned notification switch (Android app only), for habits and tasks. */
export function StickyToggle({ task }: { task: Task }) {
  const update = useUpdateTask();
  const { data: tasks = [] } = useQuery(tasksQuery);
  const { data: completions = [] } = useQuery(completionsQuery);
  if (!isNativeApp()) return null;
  const active = activeSticky(tasks, completions);
  const full = !task.sticky && active.length >= MAX_STICKY;

  return (
    <label className="mt-3 flex items-center justify-between gap-3 rounded-xl border bg-card p-3">
      <span>
        <span className="block text-sm">Sticky reminder</span>
        <span className="block text-xs text-muted-foreground">
          Every hour, {hour(STICKY_FROM)} to {hour(STICKY_TO)}, until done. Max {MAX_STICKY} in
          total{full ? " (all used)" : ""}.
        </span>
      </span>
      <Switch
        checked={!!task.sticky}
        disabled={full}
        onCheckedChange={(sticky) => {
          update.mutate({ id: task.id, patch: { sticky } });
          if (sticky)
            void enableNotifications().then((r) => {
              if (r !== "granted") toast.error("Allow notifications in phone settings.");
            });
        }}
      />
    </label>
  );
}
