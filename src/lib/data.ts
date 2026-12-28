import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAudio } from "./audio-store";
import { canAddHabit, clampGoal, DEFAULT_GOAL, rankIndex } from "./habits";
import { toDayKey } from "./stats";
import { newId, readDB, updateDB, type Task, type TimeLog, type VoiceNote } from "./store";

export type { Completion, Task, TimeLog, VoiceNote } from "./store";

// All on-device data shares the "db" prefix so one invalidation refreshes every view.
export const DB_KEY = ["db"] as const;

/** Dragged order first to last; items never dragged go on top, newest first. */
const byPosition = (a: Task, b: Task) =>
  (a.position ?? -1) - (b.position ?? -1) || b.created_at.localeCompare(a.created_at);

export const tasksQuery = queryOptions({
  queryKey: [...DB_KEY, "tasks"],
  queryFn: () =>
    readDB()
      .tasks.filter((t) => !t.archived)
      .sort(byPosition),
  staleTime: Infinity,
});

export const completionsQuery = queryOptions({
  queryKey: [...DB_KEY, "completions"],
  queryFn: () => readDB().completions,
  staleTime: Infinity,
});

export const timeLogsQuery = queryOptions({
  queryKey: [...DB_KEY, "time_logs"],
  queryFn: () => readDB().time_logs,
  staleTime: Infinity,
});

export const voiceNotesQuery = (taskId: string) =>
  queryOptions({
    queryKey: [...DB_KEY, "voice_notes", taskId],
    queryFn: () =>
      readDB()
        .voice_notes.filter((v) => v.task_id === taskId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    staleTime: Infinity,
  });

export const profileQuery = queryOptions({
  queryKey: [...DB_KEY, "profile"],
  queryFn: () => readDB().profile,
  staleTime: Infinity,
});

function useLocalMutation<I, O>(fn: (input: I) => O) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: I) => fn(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: DB_KEY }),
  });
}

export function useCreateTask() {
  return useLocalMutation(
    (input: {
      title: string;
      kind: Task["kind"];
      category: string;
      due_date: string | null;
      goal_days?: number;
    }) => {
      const db = readDB();
      if (input.kind === "habit" && !canAddHabit(db.tasks))
        throw new Error("All 3 habit slots are in use. Reach a goal to open one.");
      const task: Task = {
        id: newId(),
        title: input.title,
        kind: input.kind,
        category: input.category,
        due_date: input.due_date,
        notes: "",
        reminder_at: null,
        reminder_sent: false,
        // Early reminders are chosen on the task, in the date pop-up ("Remind me earlier").
        remind_before: [],
        reminders_fired: [],
        alarm: false,
        daily_time: null,
        daily_fired_on: null,
        goal_days: clampGoal(input.goal_days ?? DEFAULT_GOAL),
        finished_at: null,
        archived: false,
        created_at: new Date().toISOString(),
      };
      updateDB((d) => ({ ...d, tasks: [...d.tasks, task] }));
      return task;
    },
  );
}

/** Starts a new goal for a habit that reached its last one (needs a free slot). */
export function useRestartHabit() {
  return useLocalMutation(({ id, goal }: { id: string; goal: number }) => {
    if (!canAddHabit(readDB().tasks))
      throw new Error("All 3 habit slots are in use. Reach a goal to open one.");
    updateDB((db) => ({
      ...db,
      tasks: db.tasks.map((t) =>
        t.id === id ? { ...t, goal_days: clampGoal(goal), finished_at: null } : t,
      ),
    }));
  });
}

export function useUpdateTask() {
  return useLocalMutation(({ id, patch }: { id: string; patch: Partial<Omit<Task, "id">> }) =>
    updateDB((db) => ({
      ...db,
      tasks: db.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),
  );
}

export function useDeleteTask() {
  return useLocalMutation((id: string) => {
    const notes = readDB().voice_notes.filter((v) => v.task_id === id);
    notes.forEach((n) => void deleteAudio(n.audio_key).catch(() => {}));
    updateDB((db) => ({
      ...db,
      tasks: db.tasks.filter((t) => t.id !== id),
      completions: db.completions.filter((c) => c.task_id !== id),
      time_logs: db.time_logs.filter((l) => l.task_id !== id),
      voice_notes: db.voice_notes.filter((v) => v.task_id !== id),
    }));
  });
}

/**
 * Checks an item on/off for a day. For habits it also tracks rank changes and marks the
 * goal reached; the result tells the screen what changed so it can show it.
 */
export function useToggleCompletion() {
  return useLocalMutation(
    ({ taskId, day, done }: { taskId: string; day: string; done: boolean }) => {
      const result = { title: "", rankBefore: 0, rankAfter: 0, reached: false, goal: 0 };
      updateDB((db) => {
        const before = db.completions.filter((c) => c.task_id === taskId).length;
        const rest = db.completions.filter(
          (c) => !(c.task_id === taskId && c.completed_on === day),
        );
        const completions = done
          ? [
              ...rest,
              {
                id: newId(),
                task_id: taskId,
                completed_on: day,
                created_at: new Date().toISOString(),
              },
            ]
          : rest;
        const count = completions.filter((c) => c.task_id === taskId).length;
        const tasks = db.tasks.map((t) => {
          if (t.id !== taskId || t.kind !== "habit") return t;
          Object.assign(result, {
            title: t.title,
            goal: t.goal_days,
            rankBefore: rankIndex(before, t.goal_days),
            rankAfter: rankIndex(count, t.goal_days),
          });
          if (!t.finished_at && count >= t.goal_days) {
            result.reached = true;
            return { ...t, finished_at: new Date().toISOString() };
          }
          // Unchecking on the same day the goal was reached puts the habit back in progress.
          const reachedToday =
            t.finished_at && toDayKey(new Date(t.finished_at)) === toDayKey(new Date());
          if (reachedToday && count < t.goal_days) return { ...t, finished_at: null };
          return t;
        });
        return { ...db, completions, tasks };
      });
      return result;
    },
  );
}

export function useLogTime() {
  return useLocalMutation(
    (input: { taskId: string; source: TimeLog["source"]; startedAt: Date; seconds: number }) => {
      const log: TimeLog = {
        id: newId(),
        task_id: input.taskId,
        source: input.source,
        started_at: input.startedAt.toISOString(),
        duration_seconds: Math.max(1, Math.round(input.seconds)),
        logged_on: toDayKey(input.startedAt),
        created_at: new Date().toISOString(),
      };
      updateDB((db) => ({ ...db, time_logs: [...db.time_logs, log] }));
      return log;
    },
  );
}

export function useDeleteTimeLog() {
  return useLocalMutation((id: string) =>
    updateDB((db) => ({ ...db, time_logs: db.time_logs.filter((l) => l.id !== id) })),
  );
}

export function useSaveVoiceNote() {
  return useLocalMutation((note: VoiceNote) =>
    updateDB((db) => ({
      ...db,
      voice_notes: [...db.voice_notes.filter((v) => v.id !== note.id), note],
    })),
  );
}

export function useDeleteVoiceNote() {
  return useLocalMutation((note: VoiceNote) => {
    void deleteAudio(note.audio_key).catch(() => {});
    updateDB((db) => ({ ...db, voice_notes: db.voice_notes.filter((v) => v.id !== note.id) }));
  });
}

export function useUpdateProfile() {
  return useLocalMutation((patch: Partial<ReturnType<typeof readDB>["profile"]>) =>
    updateDB((db) => ({ ...db, profile: { ...db.profile, ...patch } })),
  );
}

/** Saves a new order for some items (one list on screen); everything else keeps its place. */
export function useReorderTasks() {
  return useLocalMutation((ids: string[]) =>
    updateDB((db) => {
      const all = [...db.tasks].sort(byPosition);
      const moved = new Set(ids);
      const queue = ids.map((id) => all.find((t) => t.id === id)!);
      let next = 0;
      const order = all.map((t) => (moved.has(t.id) ? queue[next++]! : t));
      const at = new Map(order.map((t, i) => [t.id, i]));
      return { ...db, tasks: db.tasks.map((t) => ({ ...t, position: at.get(t.id)! })) };
    }),
  );
}
