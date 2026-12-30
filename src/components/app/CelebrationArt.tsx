// Full-screen picture with the streak placed where it reads best. Drop more images into
// src/assets/celebrate/ and they join the rotation.
import { useEffect, useState } from "react";
import { pickLayout, type Layout } from "@/lib/art-layout";

const ART = Object.values(
  import.meta.glob<string>("../../assets/celebrate/*.{webp,jpg,png}", {
    eager: true,
    import: "default",
    query: "?url",
  }),
);

/** Takes the next picture each time. */
function nextArt(): string {
  let i = 0;
  try {
    i = Number(localStorage.getItem("sabr:art")) || 0;
    localStorage.setItem("sabr:art", String(i + 1));
  } catch {
    /* first picture */
  }
  return ART[i % ART.length]!;
}

type Scene = Layout & { src: string; contain: boolean };

const TEXT_H = 0.26;

/** Where the text starts so that it ends just above the first row with something in it. */
function textTop(px: Uint8ClampedArray, w: number, h: number): number {
  for (let y = 0; y < h; y++) {
    let lit = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (px[i]! + px[i + 1]! + px[i + 2]! > 90) lit++;
    }
    if (lit > w * 0.04) return Math.max(0.04, y / h - TEXT_H - 0.01);
  }
  return 0.3;
}

function compose(img: HTMLImageElement, sw: number, sh: number): Scene {
  const w = 48;
  const h = Math.round((w * sh) / sw);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  // A picture with a black top is shown whole, standing on the bottom edge, which
  // leaves room above it. Any other picture fills the screen.
  ctx.drawImage(img, 0, 0, img.width, img.height * 0.04, 0, 0, w, 2);
  const top = ctx.getImageData(0, 0, w, 2).data;
  const contain = top.reduce((sum, v, i) => (i % 4 === 3 ? sum : sum + v), 0) / (w * 2 * 3) < 20;

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const scale = (contain ? Math.min : Math.max)(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, contain ? h - dh : (h - dh) / 2, dw, dh);
  const px = ctx.getImageData(0, 0, w, h).data;
  const layout = pickLayout(px, w, h);
  // With empty black above the figure, bring the text down to sit just over it.
  if (contain) layout.zone = { x: 0, y: textTop(px, w, h), w: 1, h: TEXT_H };
  return { ...layout, src: img.src, contain };
}

export function CelebrationArt({ streak }: { streak: number }) {
  const [scene, setScene] = useState<Scene | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setScene(compose(img, window.innerWidth, window.innerHeight));
    img.src = nextArt();
    return () => {
      img.onload = null;
    };
  }, []);

  if (!scene) return null;
  const { zone } = scene;

  return (
    <>
      <img
        src={scene.src}
        alt=""
        className={`art-in absolute inset-0 size-full ${scene.contain ? "object-contain object-bottom" : "object-cover"}`}
      />
      <span
        className="absolute flex flex-col items-center justify-center px-3"
        style={{
          left: `${zone.x * 100}%`,
          top: `${zone.y * 100}%`,
          width: `${zone.w * 100}%`,
          height: `${zone.h * 100}%`,
          color: scene.ink,
          background: `radial-gradient(closest-side, color-mix(in srgb, ${scene.shade} 70%, transparent), transparent)`,
        }}
      >
        <span
          className="streak-pop font-party text-[7.5rem] leading-none"
          style={{
            color: scene.accent,
            textShadow: `0 4px 0 ${scene.dark ? "rgb(0 0 0 / 0.55)" : "rgb(255 255 255 / 0.85)"}, 0 0 28px ${scene.shade}`,
          }}
        >
          {streak}
        </span>
        <span className="text-up font-party text-3xl uppercase tracking-wide">Day streak</span>
        <span className="text-up mt-1 text-xs font-medium opacity-80">
          All done today. Tap to close.
        </span>
      </span>
    </>
  );
}
