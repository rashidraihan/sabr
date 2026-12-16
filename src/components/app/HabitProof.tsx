import { useServerFn } from "@tanstack/react-start";
import { Mic } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useCheckIn } from "@/hooks/use-check-in";
import { enforceAudioBudget, pickMime, recorderOptions } from "@/lib/audio-budget";
import { blobToBase64, putAudio } from "@/lib/audio-store";
import { useSaveVoiceNote, type VoiceNote } from "@/lib/data";
import { clearProof, currentProof, PROOF_SECONDS, subscribeProof } from "@/lib/proof";
import { newId } from "@/lib/store";
import { transcribeMemo } from "@/lib/voice.functions";

/** Asks for a 1-minute spoken proof before a habit check-in counts. */
export function HabitProof() {
  const req = useSyncExternalStore(subscribeProof, currentProof, () => null);
  const checkIn = useCheckIn();
  const save = useSaveVoiceNote();
  const transcribe = useServerFn(transcribeMemo);
  const [left, setLeft] = useState(PROOF_SECONDS);
  const [recording, setRecording] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    setLeft(PROOF_SECONDS);
    setRecording(false);
  }, [req]);

  useEffect(
    () => () => {
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  if (!req) return null;
  const r = req;

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Recording isn't supported in this browser");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error("Sabrmark needs the microphone to check in a habit");
      return;
    }
    const mimeType = pickMime();
    const recorder = new MediaRecorder(stream, recorderOptions(mimeType));
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const type = (recorder.mimeType || mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
      void finish(new Blob(chunks, { type }), type);
    };
    rec.current = recorder;
    const startedAt = Date.now();
    recorder.start(1000);
    setRecording(true);
    const tick = window.setInterval(() => {
      const remaining = PROOF_SECONDS - Math.floor((Date.now() - startedAt) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        window.clearInterval(tick);
        if (recorder.state === "recording") recorder.stop();
      }
    }, 250);
  }

  async function finish(blob: Blob, mime: string) {
    const note: VoiceNote = {
      id: newId(),
      task_id: r.taskId,
      audio_key: newId(),
      mime,
      transcript: "",
      duration_seconds: PROOF_SECONDS,
      created_at: new Date().toISOString(),
    };
    try {
      await putAudio(note.audio_key, blob);
      await save.mutateAsync(note);
    } catch {
      toast.error("Couldn't save the recording on this device");
      clearProof();
      return;
    }
    checkIn(r.taskId, r.day, true, { proven: true });
    clearProof();
    void enforceAudioBudget();
    try {
      const { text } = await transcribe({
        data: { audioBase64: await blobToBase64(blob), mimeType: mime },
      });
      save.mutate({ ...note, transcript: text || "(no speech detected)" });
    } catch {
      // The check-in and audio are saved; the text can be retried from the habit's page.
    }
  }

  const pct = ((PROOF_SECONDS - left) / PROOF_SECONDS) * 100;

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-background/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proof-title"
        className="w-full max-w-sm rounded-3xl border bg-card p-6 text-center shadow-lg"
      >
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Check-in proof
        </p>
        <h2 id="proof-title" className="mt-1 text-balance text-lg font-semibold">
          {r.title}
        </h2>
        <p className="mt-2 text-pretty text-sm text-muted-foreground">
          Talk for one minute about how you did it. The recording runs the full minute and
          can't be redone.
        </p>

        <div className="relative mx-auto mt-6 grid size-28 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="46" fill="none" strokeWidth="6" className="stroke-muted" />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              className="stroke-primary transition-[stroke-dashoffset] duration-300"
              strokeDasharray={289}
              strokeDashoffset={289 - (289 * pct) / 100}
            />
          </svg>
          {recording ? (
            <span className="font-mono text-3xl font-medium tabular" aria-live="polite">
              {left}s
            </span>
          ) : (
            <Mic className="size-8 text-primary" />
          )}
        </div>

        {recording ? (
          <p className="mt-5 text-sm text-destructive">● Recording — keep talking</p>
        ) : (
          <div className="mt-5 flex justify-center gap-2">
            <button
              onClick={clearProof}
              className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-muted"
            >
              Not now
            </button>
            <button
              onClick={start}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Start 1-minute recording
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
