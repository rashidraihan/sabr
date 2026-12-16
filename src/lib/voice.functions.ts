import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// ~2 minutes of compressed audio is well under 3 MB; cap the base64 payload accordingly.
const Input = z.object({
  audioBase64: z.string().min(100).max(8_000_000),
  mimeType: z.string().max(100),
});

const TRANSCRIBE_MODEL = process.env["TRANSCRIBE_MODEL"] ?? "gpt-4o-mini-transcribe";

/** Turns a short voice memo into text. Audio is not stored on the server. */
export const transcribeMemo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env["OPENAI_API_KEY"];
    if (!apiKey) throw new Error("Transcription is not set up: missing OPENAI_API_KEY.");

    const type = data.mimeType.split(";")[0] || "audio/webm";
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    const file = new File([Buffer.from(data.audioBase64, "base64")], `memo.${ext}`, { type });

    const form = new FormData();
    form.append("file", file);
    form.append("model", TRANSCRIBE_MODEL);
    form.append("response_format", "json");

    let res: Response;
    try {
      res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
    } catch (e) {
      console.error("Transcription request failed", e);
      throw new Error("Transcription failed. Try again.");
    }

    if (!res.ok) {
      console.error("Transcription failed", res.status, await res.text().catch(() => ""));
      if (res.status === 429) throw new Error("Too many requests — try again in a minute.");
      if (res.status === 402) throw new Error("Transcription credits are used up for now.");
      throw new Error("Transcription failed. Try again.");
    }

    const result = (await res.json()) as { text?: string };
    return { text: (result.text ?? "").trim() };
  });
