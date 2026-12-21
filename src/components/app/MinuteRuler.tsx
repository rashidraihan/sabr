import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const STEP = 12; // pixels per minute tick
const QUICK = [0, 15, 30, 45];
const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (n: number) => Math.max(0, Math.min(59, n));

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
  const ref = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  const gliding = useRef(false);
  valueRef.current = value;

  // Keep the ruler in step when the value changes from outside (a button, the keyboard, or opening).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || gliding.current) return;
    if (Math.round(el.scrollLeft / STEP) !== value) el.scrollLeft = value * STEP;
  }, [value]);

  function go(minute: number, smooth = true) {
    const m = clamp(minute);
    onChange(m);
    const el = ref.current;
    if (!el) return;
    if (smooth && typeof el.scrollTo === "function") {
      gliding.current = true;
      el.scrollTo({ left: m * STEP, behavior: "smooth" });
      window.setTimeout(() => (gliding.current = false), 500);
    } else {
      el.scrollLeft = m * STEP;
    }
  }

  return (
    <div className="px-1">
      <div
        className="mx-auto h-0 w-0 border-x-[9px] border-t-[11px] border-x-transparent border-t-primary"
        aria-hidden="true"
      />
      <div className="relative -mt-0.5">
        <div
          ref={ref}
          role="slider"
          tabIndex={0}
          aria-label="Minutes"
          aria-valuemin={0}
          aria-valuemax={59}
          aria-valuenow={value}
          onScroll={() => {
            const el = ref.current;
            if (!el) return;
            const m = clamp(Math.round(el.scrollLeft / STEP));
            if (m !== valueRef.current) onChange(m);
          }}
          onKeyDown={(e) => {
            const delta =
              e.key === "ArrowRight" || e.key === "ArrowUp"
                ? 1
                : e.key === "ArrowLeft" || e.key === "ArrowDown"
                  ? -1
                  : 0;
            if (delta) {
              e.preventDefault();
              go(value + delta, false);
            }
          }}
          className="h-[72px] snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-xl bg-muted/60 outline-none [-webkit-mask-image:linear-gradient(to_right,transparent,#000_16%,#000_84%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_16%,#000_84%,transparent)] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex h-full w-max px-[calc(50%-6px)]">
            {Array.from({ length: 60 }, (_, i) => {
              const five = i % 5 === 0;
              return (
                <div
                  key={i}
                  className="flex h-full w-3 shrink-0 snap-center flex-col items-center justify-end pb-1.5"
                >
                  <i
                    className={cn(
                      "block rounded-sm transition-[height,background-color]",
                      i === value
                        ? "h-9 w-[3px] bg-primary"
                        : five
                          ? "h-7 w-[1.5px] bg-muted-foreground/85"
                          : "h-4 w-[1.5px] bg-muted-foreground/45",
                    )}
                  />
                  <span className="h-3.5 text-[10px] leading-[14px] text-muted-foreground">
                    {five ? pad(i) : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded bg-primary/35"
          aria-hidden="true"
        />
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => go(q)}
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
