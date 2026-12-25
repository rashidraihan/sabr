import { useRef } from "react";
import { ScrollRuler, type RulerApi } from "@/components/app/ScrollRuler";
import { cn } from "@/lib/utils";

const QUICK = [0, 15, 30, 45];
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Pick any minute from 0 to 59 by swiping a ruler. The arrow above the middle shows where the
 * number lands; the quick buttons jump to :00, :15, :30 and :45.
 */
export function MinuteRuler({
  value,
  onChange,
}: {
  value: number;
  onChange: (minute: number) => void;
}) {
  const api = useRef<RulerApi>(null);
  return (
    <div className="px-1">
      <ScrollRuler
        apiRef={api}
        value={value}
        onChange={onChange}
        count={60}
        step={12}
        labelEvery={5}
        ariaLabel="Minutes"
      />
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => api.current?.go(q)}
            className={cn(
              "h-8 rounded-lg text-xs tabular transition-colors",
              q === value
                ? "bg-primary font-medium text-primary-foreground"
                : "bg-muted/60 hover:bg-muted",
            )}
          >
            :{pad(q)}
          </button>
        ))}
      </div>
    </div>
  );
}
