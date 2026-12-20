import { createHmac, randomUUID } from "node:crypto";
import { z } from "zod";
import { isBoundedWav, MAX_AUDIO_BYTES, TRANSCRIPTION_MODEL, TRANSCRIPTION_RESERVATION } from "../../domain/intake/audio";
import { MAX_DESCRIPTION } from "../../domain/intake/schema";
import { readBoundedJson } from "../intake/body";
import type { BudgetRepository } from "../intake/service";

const reply = (status: number, code: string, fields: object = {}) =>
  Response.json({ code, ...fields }, { status, headers: { "Cache-Control": "no-store" } });
const result = z.object({ text: z.string().trim().min(1).max(MAX_DESCRIPTION) });

export function groqTranscriber(key: string, transport = fetch) {
  return async (audio: ArrayBuffer, signal: AbortSignal) => {
    const form = new FormData();
    form.set("file", new Blob([audio], { type: "audio/wav" }), "recording.wav");
    form.set("model", TRANSCRIPTION_MODEL);
    form.set("response_format", "json");
    const response = await transport("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form, signal, redirect: "error", cache: "no-store",
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      return response.status === 429 ? { code: "provider_quota" } as const : { code: "provider_error" } as const;
    }
    const parsed = result.safeParse(await readBoundedJson(response.body, 32_768).catch(() => null));
    return parsed.success ? { code: "ok", text: parsed.data.text } as const : { code: "provider_error" } as const;
  };
}

type Runtime = { origin: string; secret: string; ip(request: Request): string | null;
  budget: BudgetRepository; transcribe: ReturnType<typeof groqTranscriber> };

async function readAudio(body: ReadableStream<Uint8Array> | null) {
  if (!body) return null;
  const reader = body.getReader();
  const bytes = new Uint8Array(new ArrayBuffer(MAX_AUDIO_BYTES));
  let length = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) return bytes.buffer.slice(0, length);
      if (length + next.value.length > bytes.length) return null;
      bytes.set(next.value, length);
      length += next.value.length;
    }
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export async function transcribeRecording(request: Request, config: Runtime | null) {
  if (!config) return reply(503, "disabled");
  if (request.headers.get("origin") !== config.origin || request.headers.get("sec-fetch-site") === "cross-site") return reply(403, "origin");
  if (request.headers.get("x-tokenyield-audio-consent") !== "yes") return reply(400, "consent");
  if (request.headers.get("content-type") !== "audio/wav") return reply(415, "audio_format");
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES) return reply(413, "audio_too_large");
  const ip = config.ip(request);
  if (!ip) return reply(503, "guard_unavailable");
  const audio = await readAudio(request.body).catch(() => null);
  if (!audio) return reply(413, "audio_too_large");
  if (!isBoundedWav(new Uint8Array(audio))) return reply(400, "audio_format");
  const subject = createHmac("sha256", config.secret).update(ip).digest("hex");
  const id = randomUUID();
  const allowed = await config.budget.reserve(id, subject, TRANSCRIPTION_RESERVATION).catch(() => null);
  if (allowed === null) return reply(503, "guard_unavailable");
  if (allowed !== "reserved") return reply(429, allowed);
  const outcome = await config.transcribe(audio, AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]))
    .catch(() => ({ code: "provider_error" } as const));
  const settled = await config.budget.settle(id, outcome.code === "ok" ? TRANSCRIPTION_RESERVATION : null).catch(() => false);
  if (!settled) return reply(503, "guard_unavailable");
  if (outcome.code === "ok") return reply(200, "ok", { text: outcome.text });
  return reply(outcome.code === "provider_quota" ? 429 : 502, outcome.code);
}
