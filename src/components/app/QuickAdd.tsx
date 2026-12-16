import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { useCreateTask } from "@/lib/data";
import { fromDayKey } from "@/lib/stats";
import { cn } from "@/lib/utils";

/** Adds tasks. `day` is the date new tasks are planned for (today = no fixed date). Habits are added on the Habits tab. */
export function QuickAdd({
  defaultCategory,
  day,
  today,
}: {
  defaultCategory: CategoryId | "all";
  day: string;
  today: string;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>(
    defaultCategory === "all" ? "personal" : defaultCategory,
  );
  const create = useCreateTask();
  const isPast = day < today;
  const planned = day > today;
  const dayLabel = fromDayKey(day).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    setTitle("");
    try {
      await create.mutateAsync({
        title: t,
        kind: "task",
        category,
        due_date: planned ? day : null,
      });
      if (planned) toast.success(`Planned for ${dayLabel}`, { description: "Reminders are set before the day." });
    } catch (err) {
      setTitle(t);
      toast.error(err instanceof Error ? err.message : "Couldn't add that. Try again.");
    }
  }

  if (isPast) return null;

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border bg-card p-2 focus-within:ring-2 focus-within:ring-ring/30"
    >
      <div className="flex items-center gap-2 px-2">
        <Plus className="size-5 shrink-0 text-primary" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={planned ? `Plan a task for ${dayLabel}…` : "Add a task…"}
          aria-label="New item title"
          className="h-10 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-40"
        >
          Add
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t px-1 pt-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            aria-pressed={category === c.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs",
              category === c.id
                ? "bg-secondary font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className={cn("size-2 rounded-full", c.dot)} /> {c.label}
          </button>
        ))}
      </div>
    </form>
  );
}
