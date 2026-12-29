// A small particle flame on a canvas: hot white core, orange body, red tips and rising sparks.
import { useEffect, useRef } from "react";

const W = 220;
const H = 240;
const COLORS = ["255,214,110", "255,140,20", "225,55,15", "140,20,10"];

function sprite(rgb: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `rgba(${rgb},0.7)`);
  fade.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function Fire() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const sprites = COLORS.map(sprite);
    const make = (spark: boolean) => {
      const off = (Math.random() - 0.5) * (spark ? 110 : 90);
      return {
        x: W / 2 + off,
        y: H - 40,
        vx: -off / 70 + (Math.random() - 0.5) * (spark ? 1.6 : 0.5),
        vy: -(1.8 + Math.random() * (spark ? 3 : 2.2) - Math.abs(off) / 60),
        size: spark ? 5 + Math.random() * 4 : 34 + Math.random() * 30 - Math.abs(off) * 0.35,
        life: 0,
        max: spark ? 50 + Math.random() * 30 : 34 + Math.random() * 26,
        spark,
      };
    };
    const parts = Array.from({ length: 100 }, (_, i) => {
      const p = make(i % 10 === 0);
      p.life = -Math.random() * 30;
      return p;
    });
    let frame = 0;
    let t = 0;
    const draw = () => {
      t++;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      parts.forEach((p, i) => {
        if (++p.life < 0) return;
        if (p.life > p.max) parts[i] = p = make(p.spark);
        const age = p.life / p.max;
        p.x += p.vx + Math.sin((t + i * 7) / 9) * 0.6 * age;
        p.y += p.vy;
        const size = p.size * (p.spark ? 1 : 1 - age * 0.7);
        ctx.globalAlpha = Math.min(1, p.life / 5) * (1 - age * age);
        const colour = p.spark ? 1 : Math.min(3, Math.floor(age * 4));
        ctx.drawImage(sprites[colour]!, p.x - size / 2, p.y - size / 2, size, size * 1.6);
      });
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} width={W} height={H} aria-hidden="true" className="-mb-6 shrink-0" />;
}
