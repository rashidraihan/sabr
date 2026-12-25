import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";
import { cn } from "@/lib/utils";

export type RulerApi = { go: (value: number, smooth?: boolean) => void };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A ruler you swipe sideways. The arrow above the middle shows where the number lands, the
 * chosen tick turns bold, and the arrow keys move one step. Used for hours and minutes.
 */
export function ScrollRuler({
  value,
  onChange,
  count,
  step = 12,
  labelEvery = 5,
  format = pad,
  ariaLabel,
  compact = false,
  apiRef,
}: {
  value: number;
  onChange: (value: number) => void;
  /** Ticks 0 to count - 1. */
  count: number;
  /** Pixels between ticks. */
  step?: number;
  labelEvery?: number;
  format?: (value: number) => string;
  ariaLabel: string;
  compact?: boolean;
  apiRef?: Ref<RulerApi>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  const gliding = useRef(false);
  valueRef.current = value;
  const clamp = (n: number) => Math.max(0, Math.min(count - 1, n));

  // Keep the ruler in step when the value changes from outside (a button, the keyboard, opening).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || gliding.current) return;
    if (Math.round(el.scrollLeft / step) !== value) el.scrollLeft = value * step;
  }, [value, step]);

  function go(next: number, smooth = true) {
    const v = clamp(next);
    onChange(v);
    const el = ref.current;
    if (!el) return;
    if (smooth && typeof el.scrollTo === "function") {
      gliding.current = true;
      el.scrollTo({ left: v * step, behavior: "smooth" });
      window.setTimeout(() => (gliding.current = false), 500);
    } else {
      el.scrollLeft = v * step;
    }
  }
  useImperativeHandle(apiRef, () => ({ go }));

  return (
    <div>
      <div
        className="mx-auto h-0 w-0 border-x-[9px] border-t-[11px] border-x-transparent border-t-primary"
        aria-hidden="true"
      />
      <div className="relative -mt-0.5">
        <div
          ref={ref}
          role="slider"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-valuemin={0}
          aria-valuemax={count - 1}
          aria-valuenow={value}
          onScroll={() => {
            const el = ref.current;
            if (!el) return;
            const v = clamp(Math.round(el.scrollLeft / step));
            if (v !== valueRef.current) onChange(v);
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
          className={cn(
            "snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-xl bg-muted/60 outline-none [-webkit-mask-image:linear-gradient(to_right,transparent,#000_16%,#000_84%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_16%,#000_84%,transparent)] [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden",
            compact ? "h-[56px]" : "h-[72px]",
          )}
        >
          <div className="flex h-full w-max" style={{ padding: `0 calc(50% - ${step / 2}px)` }}>
            {Array.from({ length: count }, (_, i) => {
              const labelled = i % labelEvery === 0;
              return (
                <div
                  key={i}
                  style={{ width: step }}
                  className="flex h-full shrink-0 snap-center flex-col items-center justify-end pb-1.5"
                >
                  <i
                    className={cn(
                      "block rounded-sm transition-[height,background-color]",
                      i === value
                        ? compact
                          ? "h-7 w-[3px] bg-primary"
                          : "h-9 w-[3px] bg-primary"
                        : labelled
                          ? compact
                            ? "h-5 w-[1.5px] bg-muted-foreground/85"
                            : "h-7 w-[1.5px] bg-muted-foreground/85"
                          : compact
                            ? "h-3 w-[1.5px] bg-muted-foreground/45"
                            : "h-4 w-[1.5px] bg-muted-foreground/45",
                    )}
                  />
                  <span className="h-3.5 whitespace-nowrap text-[10px] leading-[14px] text-muted-foreground">
                    {labelled ? format(i) : ""}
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
    </div>
  );
}
