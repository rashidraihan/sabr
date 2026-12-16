import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import samurai from "@/assets/opening/samurai-blossom-940.webp.asset.json";
import desert from "@/assets/opening/desert-warrior-940.webp.asset.json";
import rider from "@/assets/opening/green-rider-940.webp.asset.json";
import cockpit from "@/assets/opening/cockpit-940.webp.asset.json";
import storm from "@/assets/opening/storm-longship-940.webp.asset.json";
import ghost from "@/assets/opening/ghost-940.webp.asset.json";
import samuraiSmall from "@/assets/opening/samurai-blossom-480.webp.asset.json";
import desertSmall from "@/assets/opening/desert-warrior-480.webp.asset.json";
import riderSmall from "@/assets/opening/green-rider-480.webp.asset.json";
import cockpitSmall from "@/assets/opening/cockpit-480.webp.asset.json";
import stormSmall from "@/assets/opening/storm-longship-480.webp.asset.json";
import ghostSmall from "@/assets/opening/ghost-480.webp.asset.json";
import { Button } from "@/components/ui/button";
import { profileQuery } from "@/lib/data";

// Cinematic, faceless artwork; only one image loads per opening.
const ART = [
  { src: samurai.url, small: samuraiSmall.url, theme: "samurai", alt: "Armoured samurai beneath cherry blossoms with a pagoda and mountain behind" },
  { src: desert.url, small: desertSmall.url, theme: "desert", alt: "Robed warrior with a curved sword in the desert beneath a date palm at sunset" },
  { src: rider.url, small: riderSmall.url, theme: "rider", alt: "Armoured rider on horseback crossing an open green field" },
  { src: cockpit.url, small: cockpitSmall.url, theme: "cockpit", alt: "Fighter pilot in a helmet inside a glowing jet cockpit at sunset" },
  { src: storm.url, small: stormSmall.url, theme: "storm", alt: "Viking longship rowing through a storm at sea" },
  { src: ghost.url, small: ghostSmall.url, theme: "ghost", alt: "Soldier in a skull mask holding a rifle in green-lit darkness" },
] as const;

const SHOW_MS = 3200;
const FADE_MS = 500;
// The originals are portrait: wide screens show the full composition, not a huge crop.
const ART_SIZES = "(min-aspect-ratio: 4/5) min(56.22vh, 940px), max(100vw, 56.22vh)";

/** Opening screen, shown each time the app is opened. Tap to skip. */
export function Splash() {
  const [stage, setStage] = useState<"on" | "out" | "gone">("on");

  const [art] = useState(() => ART[Math.floor(Math.random() * ART.length)] ?? ART[0]);
  const [ready, setReady] = useState(false);
  const { data: profile } = useQuery(profileQuery);
  const name = profile?.display_name.trim();

  useEffect(() => {
    if (stage !== "on") return;
    if (!ready) return;
    const t = window.setTimeout(() => setStage("out"), SHOW_MS);
    return () => window.clearTimeout(t);
  }, [stage, ready]);

  useEffect(() => {
    if (stage !== "out") return;
    const t = window.setTimeout(() => setStage("gone"), FADE_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  if (stage === "gone") return null;

  return (
    <div
      data-opening-art={art.theme}
      data-ready={ready}
      className={`opening-screen fixed inset-0 z-50 overflow-hidden bg-opening-background text-opening-foreground ${stage === "out" ? "opening-out" : ""}`}
    >
      <img
        src={art.src}
        srcSet={`${art.small} 480w, ${art.src} 940w`}
        sizes={ART_SIZES}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="opening-backdrop absolute inset-0 h-full w-full object-cover"
      />
      <img
        src={art.src}
        srcSet={`${art.small} 480w, ${art.src} 940w`}
        sizes={ART_SIZES}
        alt={art.alt}
        onLoad={() => setReady(true)}
        onError={() => setReady(true)}
        decoding="async"
        fetchPriority="high"
        className="opening-art absolute inset-0 h-full w-full"
      />
      <div className="opening-shade absolute inset-0"
      />
      <div className="opening-caption absolute inset-x-0 bottom-[9%] flex flex-col items-center px-6 text-center">
        <h1
          className="text-5xl font-black leading-none tracking-normal text-opening-accent sm:text-6xl md:text-7xl"
          aria-label="Sabrmark"
        >
          SABRMARK
        </h1>
        {name && (
          <p className="mt-4 max-w-full break-words text-lg text-opening-foreground">
            Welcome back, {name}
          </p>
        )}
        <p className="mt-3 text-[13px] uppercase tracking-normal text-opening-foreground/85">
          Small marks. Long patience.
        </p>
      </div>
      <Button
        variant="ghost"
        aria-label="Skip opening screen"
        onClick={() => setStage("out")}
        className="absolute inset-0 z-10 h-full w-full rounded-none hover:bg-transparent focus-visible:ring-inset"
      />
    </div>
  );
}
