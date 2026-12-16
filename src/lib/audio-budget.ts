// Keeps voice recordings small: low bitrate while recording, and a storage cap
// that removes the oldest audio (the written text stays) when it's reached.
import { deleteAudio, getAudio } from "./audio-store";
import { readDB } from "./store";

/** ~16 kbit/s speech: about 120 KB per minute. */
export const AUDIO_BITS_PER_SECOND = 16_000;
/** All recordings together stay under this, so the whole app stays well below 50 MB. */
export const AUDIO_BUDGET_BYTES = 30 * 1024 * 1024;

export function pickMime() {
  const options = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4"];
  return (
    options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ??
    ""
  );
}

export function recorderOptions(mimeType: string): MediaRecorderOptions {
  return { audioBitsPerSecond: AUDIO_BITS_PER_SECOND, ...(mimeType ? { mimeType } : {}) };
}

/** Which audio keys to remove (oldest first) so the rest fits the budget. Pure, for tests. */
export function overBudget(
  clips: { key: string; size: number; created_at: string }[],
  budget = AUDIO_BUDGET_BYTES,
): string[] {
  let total = clips.reduce((s, c) => s + c.size, 0);
  const drop: string[] = [];
  for (const c of [...clips].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (total <= budget) break;
    drop.push(c.key);
    total -= c.size;
  }
  return drop;
}

/** Removes the oldest recordings' audio when all recordings together pass the budget. */
export async function enforceAudioBudget() {
  const clips: { key: string; size: number; created_at: string }[] = [];
  for (const n of readDB().voice_notes) {
    const b = await getAudio(n.audio_key).catch(() => undefined);
    if (b) clips.push({ key: n.audio_key, size: b.size, created_at: n.created_at });
  }
  for (const key of overBudget(clips)) await deleteAudio(key).catch(() => {});
}
