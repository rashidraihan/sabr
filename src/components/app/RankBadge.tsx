import { RANKS } from "@/lib/habits";
import { cn } from "@/lib/utils";

// Tailwind needs the full class names written out.
const RANK_TEXT: Record<string, string> = {
  iron: "text-rank-iron",
  bronze: "text-rank-bronze",
  silver: "text-rank-silver",
  gold: "text-rank-gold",
  platinum: "text-rank-platinum",
  diamond: "text-rank-diamond",
  ascendant: "text-rank-ascendant",
  immortal: "text-rank-immortal",
  radiant: "text-rank-radiant",
};

export function rankText(index: number) {
  return RANK_TEXT[RANKS[index]?.id ?? "iron"] ?? "text-rank-iron";
}

/** A small gem in the rank's colour. */
export function RankBadge({ index, className }: { index: number; className?: string }) {
  const rank = RANKS[index] ?? RANKS[0];
  const radiant = rank.id === "radiant";
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={`${rank.name} rank`}
      className={cn(
        "shrink-0",
        rankText(index),
        radiant && "drop-shadow-[0_0_6px_currentColor]",
        className,
      )}
    >
      <path d="M12 1.5 21.5 8.5 17.8 21.5H6.2L2.5 8.5Z" fill="currentColor" />
      <path d="M12 1.5 16.2 9 12 21.5 7.8 9Z" className="fill-background/30" />
      <path d="M2.5 8.5h19" className="stroke-background/40" strokeWidth="1" />
    </svg>
  );
}

/** Nine pips, filled up to the current rank — the milestones on the way to the goal. */
export function RankLadder({ index }: { index: number }) {
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {RANKS.map((r, i) => (
        <span
          key={r.id}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            i <= index ? cn("bg-current", rankText(i)) : "bg-muted",
          )}
        />
      ))}
    </div>
  );
}
