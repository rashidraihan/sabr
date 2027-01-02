import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { profileQuery } from "@/lib/data";
import { setAppReady } from "@/lib/app-ready";
import { nameSizeClass, nextArt } from "@/lib/opening";

const SHOW_MS = 900;
const FADE_MS = 250;
// The originals are portrait: wide screens show the full composition, not a huge crop.
const ART_SIZES = "(min-aspect-ratio: 4/5) min(56.22vh, 940px), max(100vw, 56.22vh)";

/** Opening screen, shown each time the app is opened. Tap to skip. */
export function Splash() {
  const [stage, setStage] = useState<"on" | "out" | "gone">("on");

  const [art] = useState(nextArt);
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

  // Once the opening screen starts to fade, held-back messages may appear.
  useEffect(() => {
    if (stage !== "on") setAppReady(true);
  }, [stage]);

  // The page behind must not scroll (or show its scrollbar) while this covers it.
  useEffect(() => {
    if (stage === "gone") return;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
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
      <div className="opening-shade absolute inset-0" />
      <div className="opening-caption absolute inset-x-0 bottom-[9%] mx-auto flex w-full max-w-sm flex-col items-center px-6 text-center">
        <h1
          className="text-6xl font-black leading-none tracking-normal text-opening-accent sm:text-7xl"
          aria-label="Sabr"
        >
          Sabr.
        </h1>
        {name && (
          <p
            className={`mt-4 line-clamp-3 w-full text-opening-foreground [overflow-wrap:anywhere] [text-wrap:balance] ${nameSizeClass(name)}`}
          >
            Welcome back, {name}
          </p>
        )}
        <p className="mt-3 text-sm tracking-normal text-opening-foreground/85">
          Progress takes patience.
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
