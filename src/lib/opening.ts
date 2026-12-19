// Opening-screen helpers: which picture to show, and how big to set the person's name.

export const OPENING_ART = [
  {
    src: "/opening/cockpit-940.webp",
    small: "/opening/cockpit-480.webp",
    theme: "cockpit",
    alt: "Fighter pilot in a helmet inside a glowing jet cockpit at sunset",
  },
  {
    src: "/opening/ghost-940.webp",
    small: "/opening/ghost-480.webp",
    theme: "ghost",
    alt: "Soldier in a skull mask holding a rifle in green-lit darkness",
  },
] as const;

export type OpeningArt = (typeof OPENING_ART)[number];

const LAST_KEY = "sabr-opening-last";

/** Alternates between the pictures, so the same one never opens twice in a row. */
export function pickArt(last: string | null, random = Math.random): OpeningArt {
  const others = OPENING_ART.filter((a) => a.theme !== last);
  const pool = others.length ? others : OPENING_ART;
  return pool[Math.floor(random() * pool.length)] ?? OPENING_ART[0];
}

export function nextArt(): OpeningArt {
  let last: string | null = null;
  try {
    last = localStorage.getItem(LAST_KEY);
  } catch {
    /* Storage may be blocked; a random pick is fine then. */
  }
  const art = pickArt(last);
  try {
    localStorage.setItem(LAST_KEY, art.theme);
  } catch {
    /* ignore */
  }
  return art;
}

/** Text size for "Welcome back, <name>": longer names step down so they stay tidy. */
export function nameSizeClass(name: string): string {
  const length = [...name].length;
  if (length <= 14) return "text-lg";
  if (length <= 30) return "text-base";
  return "text-sm";
}
