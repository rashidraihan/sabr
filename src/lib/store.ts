// On-device data store. Everything lives in this browser (localStorage);
// voice memo audio lives in IndexedDB (see audio-store.ts). No account needed.

export type Kind = "task" | "habit";

export type Task = {
  id: string;
  title: string;
  notes: string;
  category: string;
  kind: Kind;
  due_date: string | null;
  /** Optional time of day for the date ("HH:MM"). Without it the due moment is 9:00. */
  due_time?: string | null;
  reminder_at: string | null;
  reminder_sent: boolean;
  /** Future-task reminders: hours before the due date (9:00 that day). */
  remind_before: number[];
  /** Which of `remind_before` already went off. */
  reminders_fired: number[];
  /** Retired: the urgent alarm was removed. Kept so older backups still load. */
  alarm: boolean;
  /** Habits: remind every day at this time ("HH:MM"), skipped once checked in. */
  daily_time: string | null;
  /** Day the daily reminder last went off. */
  daily_fired_on: string | null;
  /** Habits: days taken off without penalty (at most one per week). */
  rest_days?: string[];
  /** Place in the list after dragging; new items have none and show first. */
  position?: number;
  /** Habits: pinned phone notification every hour until checked in. */
  sticky?: boolean;
  /** Habits only: how many check-in days reach the goal. */
  goal_days: number;
  /** Habits only: when the goal was reached (frees one of the 3 habit slots). */
  finished_at: string | null;
  archived: boolean;
  created_at: string;
};

export type Completion = { id: string; task_id: string; completed_on: string; created_at: string };

export type TimeLog = {
  id: string;
  task_id: string;
  source: "stopwatch" | "timer";
  started_at: string;
  duration_seconds: number;
  logged_on: string;
  created_at: string;
};

export type VoiceNote = {
  id: string;
  task_id: string;
  audio_key: string;
  mime: string;
  transcript: string;
  duration_seconds: number;
  created_at: string;
};

export type DB = {
  version: 1;
  profile: {
    display_name: string;
    last_backup_at: string | null;
    /** First day of the week: 0 Sunday, 1 Monday, 6 Saturday. */
    week_start: 0 | 1 | 6;
    /** Clock style; missing means follow the phone. */
    time_format?: "auto" | "12" | "24";
  };
  tasks: Task[];
  completions: Completion[];
  time_logs: TimeLog[];
  voice_notes: VoiceNote[];
};

export const STORAGE_KEY = "daymark-db-v1";

export function emptyDB(): DB {
  return {
    version: 1,
    profile: { display_name: "", last_backup_at: null, week_start: 1 },
    tasks: [],
    completions: [],
    time_logs: [],
    voice_notes: [],
  };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Fills missing fields so older or hand-edited data never crashes the app. */
export function normalizeDB(raw: unknown): DB {
  const base = emptyDB();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<DB>;
  const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  return {
    version: 1,
    profile: { ...base.profile, ...(r.profile ?? {}) },
    tasks: arr<Partial<Task>>(r.tasks)
      .filter((t) => t && typeof t.id === "string" && typeof t.title === "string")
      .map(
        (t) =>
          ({
            notes: "",
            category: "personal",
            kind: "task" as Kind,
            due_date: null,
            reminder_at: null,
            reminder_sent: false,
            remind_before: [],
            reminders_fired: [],
            alarm: false,
            daily_time: null,
            daily_fired_on: null,
            goal_days: 21,
            finished_at: null,
            archived: false,
            created_at: new Date().toISOString(),
            ...t,
          }) as Task,
      ),
    completions: arr<Completion>(r.completions).filter((c) => c && c.task_id && c.completed_on),
    time_logs: arr<TimeLog>(r.time_logs).filter((l) => l && l.task_id && l.duration_seconds > 0),
    voice_notes: arr<VoiceNote>(r.voice_notes).filter((v) => v && v.task_id && v.audio_key),
  };
}

/** Merges a backup into current data. Backup wins for the same id; check-ins dedupe per item per day. */
export function mergeDB(current: DB, incoming: DB): DB {
  const byId = <T extends { id: string }>(a: T[], b: T[]) => {
    const m = new Map(a.map((x) => [x.id, x]));
    for (const x of b) m.set(x.id, x);
    return [...m.values()];
  };
  const seen = new Set<string>();
  const completions = [...current.completions, ...incoming.completions].filter((c) => {
    const k = `${c.task_id}|${c.completed_on}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return {
    version: 1,
    profile: {
      display_name: incoming.profile.display_name || current.profile.display_name,
      last_backup_at: current.profile.last_backup_at,
      week_start: current.profile.week_start,
      ...(current.profile.time_format ? { time_format: current.profile.time_format } : {}),
    },
    tasks: byId(current.tasks, incoming.tasks),
    completions,
    time_logs: byId(current.time_logs, incoming.time_logs),
    voice_notes: byId(current.voice_notes, incoming.voice_notes),
  };
}

let cache: DB | null = null;
const listeners = new Set<() => void>();

export function readDB(): DB {
  if (cache) return cache;
  if (typeof window === "undefined") return emptyDB();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = raw ? normalizeDB(JSON.parse(raw)) : emptyDB();
  } catch {
    cache = emptyDB();
  }
  return cache;
}

export function writeDB(next: DB) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    throw new Error("Your device storage is full. Save a backup and delete old voice notes.");
  }
  listeners.forEach((l) => l());
}

export function updateDB(fn: (db: DB) => DB): DB {
  const next = fn(readDB());
  writeDB(next);
  return next;
}

export function subscribeDB(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
