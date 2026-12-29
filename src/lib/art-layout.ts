// Decides where the celebration text goes on a picture and which colour it should be,
// by looking at a tiny copy of the screen. Works for any picture.

export type Zone = { x: number; y: number; w: number; h: number };

/** Places the text may go, as fractions of the screen. Earlier ones win ties. */
export const ZONES: Zone[] = [
  { x: 0, y: 0.04, w: 1, h: 0.26 },
  { x: 0, y: 0.68, w: 1, h: 0.28 },
  { x: 0.38, y: 0.04, w: 0.62, h: 0.26 },
  { x: 0, y: 0.04, w: 0.62, h: 0.26 },
  { x: 0, y: 0.68, w: 0.62, h: 0.28 },
  { x: 0.38, y: 0.68, w: 0.62, h: 0.28 },
];

export type Layout = { zone: Zone; dark: boolean; ink: string; accent: string; shade: string };

const luma = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

function hue(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

/** `px` is RGBA data of a `w`×`h` copy of the screen exactly as it will be shown. */
export function pickLayout(px: Uint8ClampedArray, w: number, h: number): Layout {
  const L = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return luma(px[i]!, px[i + 1]!, px[i + 2]!);
  };

  let best = { score: Infinity, zone: ZONES[0]!, mean: 0, rgb: [0, 0, 0] };
  for (const zone of ZONES) {
    const x1 = Math.floor(zone.x * w);
    const y1 = Math.floor(zone.y * h);
    const x2 = Math.floor((zone.x + zone.w) * w);
    const y2 = Math.floor((zone.y + zone.h) * h);
    let n = 0;
    let sum = 0;
    let squares = 0;
    let edges = 0;
    const rgb = [0, 0, 0];
    for (let y = y1; y < y2; y++)
      for (let x = x1; x < x2; x++) {
        const v = L(x, y);
        n++;
        sum += v;
        squares += v * v;
        edges +=
          Math.abs(v - L(Math.min(x + 1, w - 1), y)) + Math.abs(v - L(x, Math.min(y + 1, h - 1)));
        for (let c = 0; c < 3; c++) rgb[c]! += px[(y * w + x) * 4 + c]!;
      }
    const mean = sum / n;
    const spread = Math.sqrt(Math.max(0, squares / n - mean * mean));
    // Calm areas win; a full-width one gets a small head start.
    const score = edges / n + spread * 0.5 - (zone.w === 1 ? 0.03 : 0);
    if (score < best.score) best = { score, zone, mean, rgb: rgb.map((v) => v / n) };
  }

  // The accent takes its hue from the picture's most colourful pixels.
  let ax = 0;
  let ay = 0;
  let weight = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i]!, px[i + 1]!, px[i + 2]!];
    const chroma = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    if (chroma < 0.2) continue;
    const a = (hue(r, g, b) * Math.PI) / 180;
    ax += Math.cos(a) * chroma * chroma;
    ay += Math.sin(a) * chroma * chroma;
    weight += chroma * chroma;
  }
  // Almost colourless pictures get a warm gold.
  const h0 = weight > 3 ? Math.round(((Math.atan2(ay, ax) * 180) / Math.PI + 360) % 360) : 40;

  const dark = best.mean < 0.55;
  const [r, g, b] = best.rgb.map(Math.round);
  return {
    zone: best.zone,
    dark,
    ink: dark ? `hsl(${h0} 40% 96%)` : `hsl(${h0} 45% 12%)`,
    accent: dark ? `hsl(${h0} 95% 68%)` : `hsl(${h0} 75% 32%)`,
    shade: `rgb(${r} ${g} ${b})`,
  };
}
