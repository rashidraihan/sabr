import { timeOpts } from "@/lib/time-format";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mic, NotebookPen, RefreshCw, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { enforceAudioBudget, pickMime, recorderOptions } from "@/lib/audio-budget";
import { blobToBase64, getAudio, putAudio } from "@/lib/audio-store";
import { useDeleteVoiceNote, useSaveVoiceNote, voiceNotesQuery, type VoiceNote } from "@/lib/data";
import { formatClock } from "@/lib/stats";
import { newId } from "@/lib/store";
import { transcribeMemo } from "@/lib/voice.functions";
import { cn } from "@/lib/utils";

const MAX_SECONDS = 120;


function AudioClip({ audioKey, mime }: { audioKey: string; mime: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null;
    getAudio(audioKey)
      .then((b) => {
        if (b) {
          u = URL.createObjectURL(b.type ? b : new Blob([b], { type: mime }));
          setUrl(u);
        }
      })
      .catch(() => {});
    return () => {
      if (u) URL.revokeObjectURL(u);
    };
  }, [audioKey, mime]);
  if (!url)
    return <span className="flex-1 text-xs text-muted-foreground">Audio not on this device</span>;
  return <audio controls preload="metadata" src={url} className="h-8 min-w-0 flex-1" />;
}

export function VoiceNotes({
  taskId,
  onAddToNotes,
}: {
  taskId: string;
  onAddToNotes: (text: string) => void;
}) {
  const { data: notes = [] } = useQuery(voiceNotesQuery(taskId));
  const save = useSaveVoiceNote();
  const del = useDeleteVoiceNote();
  const transcribe = useServerFn(transcribeMemo);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [working, setWorking] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => {
      const s = (Date.now() - startedAt.current) / 1000;
      setSeconds(s);
      if (s >= MAX_SECONDS && recRef.current?.state === "recording") recRef.current.stop();
    }, 200);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(
    () => () => {
      if (recRef.current?.state === "recording") recRef.current.stop();
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function runTranscription(note: VoiceNote, blob?: Blob) {
    setWorking(note.id);
    try {
      const audio = blob ?? (await getAudio(note.audio_key));
      if (!audio) throw new Error("The recording isn't on this device");
      const { text } = await transcribe({
        data: { audioBase64: await blobToBase64(audio), mimeType: note.mime },
      });
      await save.mutateAsync({ ...note, transcript: text || "(no speech detected)" });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Transcription failed", {
        description: "Your recording is saved — tap retry anytime.",
      });
    } finally {
      setWorking(null);
    }
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Recording isn't supported in this browser");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickMime();
      const rec = new MediaRecorder(stream, recorderOptions(mimeType));
      chunks.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const duration = Math.round((Date.now() - startedAt.current) / 1000);
        const type = (rec.mimeType || mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
        void finish(new Blob(chunks.current, { type }), duration, type);
      };
      recRef.current = rec;
      startedAt.current = Date.now();
      setSeconds(0);
      rec.start(250);
      setRecording(true);
    } catch {
      toast.error("Microphone access was blocked");
    }
  }

  async function finish(blob: Blob, duration: number, mime: string) {
    if (duration < 1 || blob.size < 500) {
      toast("That was too short to save");
      return;
    }
    const note: VoiceNote = {
      id: newId(),
      task_id: taskId,
      audio_key: newId(),
      mime,
      transcript: "",
      duration_seconds: duration,
      created_at: new Date().toISOString(),
    };
    try {
      await putAudio(note.audio_key, blob);
      await save.mutateAsync(note);
      void enforceAudioBudget();
    } catch {
      toast.error("Couldn't save the recording on this device");
      return;
    }
    await runTranscription(note, blob);
  }

  return (
    <section className="rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium">Voice notes</h2>
          <p className="text-xs text-muted-foreground">
            Up to 2 minutes. AI writes it out for you.
          </p>
        </div>
        <button
          onClick={recording ? () => recRef.current?.stop() : start}
          disabled={working !== null && !recording}
          aria-label={recording ? "Stop recording" : "Record a voice note"}
          className={cn(
            "relative grid size-12 shrink-0 place-items-center rounded-full transition-all disabled:opacity-50",
            recording
              ? "bg-destructive text-destructive-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {recording && (
            <span className="absolute inset-0 animate-ping rounded-full bg-destructive/40" />
          )}
          {recording ? (
            <Square className="relative size-4" fill="currentColor" />
          ) : (
            <Mic className="size-5" />
          )}
        </button>
      </div>
      {recording && (
        <p className="mt-3 font-mono text-sm text-destructive tabular">
          ● Recording {formatClock(seconds)} / {formatClock(MAX_SECONDS)}
        </p>
      )}

      {notes.length > 0 && (
        <ul className="mt-4 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl bg-muted/60 p-3">
              {working === n.id ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Transcribing…
                </p>
              ) : n.transcript ? (
                <p className="text-sm leading-relaxed">{n.transcript}</p>
              ) : (
                <button
                  onClick={() => runTranscription(n)}
                  className="inline-flex items-center gap-1.5 text-sm text-primary"
                >
                  <RefreshCw className="size-3.5" /> Retry transcription
                </button>
              )}
              <div className="mt-2 flex items-center gap-2">
                <AudioClip audioKey={n.audio_key} mime={n.mime} />
                {n.transcript && (
                  <button
                    onClick={() => onAddToNotes(n.transcript)}
                    aria-label="Add transcript to notes"
                    title="Add to notes"
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
                  >
                    <NotebookPen className="size-4" />
                  </button>
                )}
                <button
                  onClick={() => del.mutate(n)}
                  aria-label="Delete voice note"
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {new Date(n.created_at).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                  ...timeOpts(),
                })}{" "}
                · {formatClock(n.duration_seconds)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
