// Swipe right for done, left to delete, hold and drag to reorder. No libraries.
import { Check, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { buzz } from "@/lib/buzz";
import { cn } from "@/lib/utils";

const HOLD_MS = 350;
const TRIGGER = 0.32;

export function SwipeRow({
  id,
  done,
  canToggle,
  onToggle,
  onDelete,
  slideAway,
  onReorder,
  children,
}: {
  id: string;
  done: boolean;
  canToggle: boolean;
  onToggle: () => void;
  onDelete: () => void;
  /** Fly off and close the gap before deleting (items deleted without a question). */
  slideAway: boolean;
  onReorder: (ids: string[]) => void;
  children: ReactNode;
}) {
  const li = useRef<HTMLLIElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const g = useRef({ mode: "", x: 0, y: 0, dx: 0, armed: false, moved: false, to: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // While dragging a row the page must not scroll; only a non-passive listener can stop it.
  useEffect(() => {
    const el = li.current;
    const stop = (e: TouchEvent) => g.current.mode === "drag" && e.preventDefault();
    el?.addEventListener("touchmove", stop, { passive: false });
    return () => {
      el?.removeEventListener("touchmove", stop);
      clearTimeout(timer.current);
    };
  }, []);

  const rows = () => [...(li.current!.parentElement!.children as unknown as HTMLElement[])];

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const s = g.current;
    // Stop the first-time peek as soon as a finger lands on the row.
    li.current!.dataset["touched"] = "";
    Object.assign(s, { mode: "wait", x: e.clientX, y: e.clientY, dx: 0, armed: false });
    s.moved = false;
    const pointer = e.pointerId;
    timer.current = setTimeout(() => {
      if (s.mode !== "wait") return;
      s.mode = "drag";
      s.moved = true;
      s.to = rows().indexOf(li.current!);
      li.current!.setPointerCapture(pointer);
      li.current!.classList.add("row-lift");
      buzz(30);
    }, HOLD_MS);
  };

  const move = (e: PointerEvent) => {
    const s = g.current;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (s.mode === "wait" && Math.hypot(mx, my) > 8) {
      clearTimeout(timer.current);
      s.mode = Math.abs(mx) > Math.abs(my) && (mx < 0 || canToggle) ? "swipe" : "";
      if (s.mode) li.current!.setPointerCapture(e.pointerId);
    }
    if (s.mode === "swipe") {
      s.moved = true;
      s.dx = canToggle ? mx : Math.min(mx, 0);
      front.current!.style.transition = "none";
      front.current!.style.transform = `translateX(${s.dx}px)`;
      const armed = Math.abs(s.dx) > li.current!.offsetWidth * TRIGGER;
      if (armed && !s.armed) buzz(20);
      s.armed = armed;
      under.current!.dataset["side"] = s.dx < 0 ? "left" : done ? "undo" : "right";
      under.current!.dataset["armed"] = String(armed);
    }
    if (s.mode === "drag") {
      const all = rows();
      const from = all.indexOf(li.current!);
      const h = li.current!.offsetHeight;
      const centre = li.current!.offsetTop + h / 2 + my;
      s.to = all.filter((r, i) => i !== from && r.offsetTop + r.offsetHeight / 2 < centre).length;
      li.current!.style.transform = `translateY(${my}px) scale(1.03)`;
      all.forEach((r, i) => {
        if (i === from) return;
        const shift = i > from && i <= s.to ? -h : i < from && i >= s.to ? h : 0;
        r.style.transition = "transform .18s";
        r.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    }
  };

  const up = (e: PointerEvent) => {
    clearTimeout(timer.current);
    const s = g.current;
    const { mode } = s;
    s.mode = "";
    if (mode === "drag") {
      const all = rows();
      const ids = all.map((r) => r.dataset["id"]!);
      ids.splice(s.to, 0, ...ids.splice(all.indexOf(li.current!), 1));
      all.forEach((r) => {
        r.style.transition = "";
        r.style.transform = "";
      });
      li.current!.classList.remove("row-lift");
      if (e.type === "pointerup") onReorder(ids);
    }
    if (mode === "swipe") {
      const act = s.armed && e.type === "pointerup";
      front.current!.style.transition = "";
      if (act && s.dx < 0 && slideAway) {
        front.current!.style.transform = "translateX(-100%)";
        const gone = li.current!.animate(
          [{ height: `${li.current!.offsetHeight}px` }, { height: "0px" }],
          { duration: 160, delay: 60, fill: "forwards", easing: "ease-out" },
        );
        li.current!.style.overflow = "hidden";
        gone.onfinish = onDelete;
        return;
      }
      front.current!.style.transform = "";
      delete under.current!.dataset["side"];
      if (act) {
        if (s.dx > 0) onToggle();
        else onDelete();
      }
    }
  };

  return (
    <li
      ref={li}
      data-id={id}
      className="relative select-none [-webkit-touch-callout:none]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // A swipe or drag must not also open the item.
        if (!g.current.moved) return;
        g.current.moved = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        ref={under}
        aria-hidden="true"
        className={cn(
          "swipe-under absolute inset-0 flex items-center justify-between px-5 text-white",
        )}
      >
        <span className="swipe-right">{done ? <RotateCcw /> : <Check strokeWidth={3} />}</span>
        <span className="swipe-left ml-auto">
          <Trash2 />
        </span>
      </div>
      <div ref={front} className="relative touch-pan-y bg-card transition-transform duration-200">
        {children}
      </div>
    </li>
  );
}
