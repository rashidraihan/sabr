import { toast } from "sonner";
import { useToggleCompletion } from "@/lib/data";
import { RANKS } from "@/lib/habits";
import { requestProof } from "@/lib/proof";
import { readDB } from "@/lib/store";

/**
 * Check an item on/off, and show rank-ups and reached goals for habits.
 * Checking a habit in first asks for a 1-minute spoken proof (see HabitProof).
 */
export function useCheckIn() {
  const toggle = useToggleCompletion();
  return (taskId: string, day: string, done: boolean, opts: { proven?: boolean } = {}) => {
    const task = readDB().tasks.find((t) => t.id === taskId);
    if (done && task?.kind === "habit" && !opts.proven) {
      requestProof({ taskId, day, title: task.title });
      return;
    }
    toggle.mutate(
      { taskId, day, done },
      {
        onSuccess: (r) => {
          if (r.reached) {
            toast.success(`${r.title} reached Radiant`, {
              description: `${r.goal}-day goal complete. A habit slot is open.`,
            });
          } else if (r.rankAfter > r.rankBefore) {
            toast(`Rank up: ${RANKS[r.rankAfter]?.name}`, { description: r.title });
          } else if (done && task?.kind === "task") {
            toast("Task done", { id: "task-done", duration: 1800 });
          }
        },
        onError: () => toast.error("Couldn't save that"),
      },
    );
  };
}
