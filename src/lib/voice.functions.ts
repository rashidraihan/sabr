import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// ~2 minutes of compressed audio is well under 3 MB; cap the base64 payload accordingly.
const Input = z.object({
  audioBase64: z.string().min(100).max(8_000_000),
  mimeType: z.string().max(100),
});

/** Turns a short voice memo into text. Audio is not stored on the server. */
export const transcribeMemo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    const type = data.mimeType.split(";")[0] || "audio/webm";
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    const file = new File([Buffer.from(data.audioBase64, "base64")], `memo.${ext}`, { type });

    const { transcribeAudio, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const result = await transcribeAudio({
        model: "openai/gpt-transcribe",
        file,
        response_format: "json",
      });
      return { text: (typeof result === "string" ? result : result.text).trim() };
    } catch (e) {
      if (e instanceof GatewayError) {
        console.error("Transcription failed", e.code, e.httpStatus, e.ids);
        if (e.code === "payment_required") throw new Error("AI credits are used up for now.");
        if (e.code === "rate_limited")
          throw new Error("Too many requests — try again in a minute.");
      }
      throw new Error("Transcription failed. Try again.");
    }
  });
