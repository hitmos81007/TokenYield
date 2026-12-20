import { expect, it, vi } from "vitest";
import { AUDIO_RATE, AUDIO_SECONDS, isBoundedWav, makeWav, TRANSCRIPTION_RESERVATION } from "../../src/domain/intake/audio";
import { groqTranscriber, transcribeRecording } from "../../src/server/transcription/service";
import { intakeRuntime, sharedBudgetRuntime } from "../../src/server/intake/config";

const origin = "https://example.org";
const wave = () => makeWav(new Int16Array(AUDIO_RATE));
const request = (body = wave(), consent = "yes", from = origin) => new Request(origin, {
  method: "POST", headers: { origin: from, "Content-Type": "audio/wav", "X-TokenYield-Audio-Consent": consent }, body,
});

function fixture() {
  return { origin, secret: "x".repeat(32), ip: () => "192.0.2.1",
    budget: { reserve: vi.fn().mockResolvedValue("reserved"), settle: vi.fn().mockResolvedValue(true) },
    transcribe: vi.fn().mockResolvedValue({ code: "ok", text: "Synthetic transcript" }) };
}

it("allows a guarded transcription deployment without granting it a Gemini key", () => {
  const segment = "x".repeat(20);
  const env = {
    VERCEL: "1", APP_BASE_URL: origin, SUPABASE_URL: "https://fixture.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: [segment, segment, segment].join("."), IP_HASH_SECRET: "a".repeat(32),
    LLM_DAILY_CAP_MICROUSD: "1000000", LLM_DAILY_REQUEST_LIMIT: "100", LLM_HOURLY_IP_LIMIT: "30",
  };
  expect(sharedBudgetRuntime(env, { transcription: true })?.origin).toBe(origin);
  expect(sharedBudgetRuntime({ ...env, SUPABASE_SERVICE_ROLE_KEY: "" }, { transcription: true })).toBeNull();
  expect(intakeRuntime(env)).toBeNull();
});

it("accepts canonical mono PCM through exactly 30 seconds and rejects false length and rate", () => {
  const data = makeWav(new Int16Array(AUDIO_RATE * AUDIO_SECONDS));
  expect(isBoundedWav(new Uint8Array(data))).toBe(true);
  expect(isBoundedWav(new Uint8Array(makeWav(new Int16Array(AUDIO_RATE * AUDIO_SECONDS + 1))))).toBe(false);
  new DataView(data).setUint32(40, 1, true);
  expect(isBoundedWav(new Uint8Array(data))).toBe(false);
  const altered = wave();
  new DataView(altered).setUint32(24, 8000, true);
  expect(isBoundedWav(new Uint8Array(altered))).toBe(false);
});

it("does not reserve or call the provider for absent consent, cross-origin requests, invalid audio or disabled configuration", async () => {
  const config = fixture();
  expect((await transcribeRecording(request(wave(), "no"), config)).status).toBe(400);
  expect((await transcribeRecording(request(wave(), "yes", "https://other.test"), config)).status).toBe(403);
  expect((await transcribeRecording(request(new ArrayBuffer(50)), config)).status).toBe(400);
  expect((await transcribeRecording(request(makeWav(new Int16Array(AUDIO_RATE * AUDIO_SECONDS + 1))), config)).status).toBe(413);
  expect((await transcribeRecording(request(), null)).status).toBe(503);
  expect(config.budget.reserve).not.toHaveBeenCalled();
  expect(config.transcribe).not.toHaveBeenCalled();
});

it("reserves a bounded 334 microUSD before sending audio and settles the conservative amount", async () => {
  const config = fixture();
  const response = await transcribeRecording(request(), config);
  expect(await response.json()).toEqual({ code: "ok", text: "Synthetic transcript" });
  const [id, subject, bound] = config.budget.reserve.mock.calls[0];
  expect(subject).toMatch(/^[a-f0-9]{64}$/);
  expect(bound).toBe(TRANSCRIPTION_RESERVATION);
  expect(TRANSCRIPTION_RESERVATION).toBe(334);
  expect(config.budget.reserve.mock.invocationCallOrder[0]).toBeLessThan(config.transcribe.mock.invocationCallOrder[0]);
  expect(config.budget.settle).toHaveBeenCalledWith(id, TRANSCRIPTION_RESERVATION);
});

it("blocks on quota, budget and database errors and keeps reservations for ambiguous provider failures", async () => {
  const config = fixture();
  for (const reason of ["budget_exhausted", "rate_limit"]) {
    config.budget.reserve.mockResolvedValueOnce(reason);
    const response = await transcribeRecording(request(), config);
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ code: reason });
  }
  config.budget.reserve.mockRejectedValueOnce(new Error("database unavailable"));
  expect((await transcribeRecording(request(), config)).status).toBe(503);
  expect(config.transcribe).not.toHaveBeenCalled();
  config.transcribe.mockResolvedValueOnce({ code: "provider_quota" });
  expect(await (await transcribeRecording(request(), config)).json()).toEqual({ code: "provider_quota" });
  expect(config.budget.settle).toHaveBeenLastCalledWith(expect.any(String), null);
  config.transcribe.mockRejectedValueOnce(new Error("timeout"));
  expect((await transcribeRecording(request(), config)).status).toBe(502);
  expect(config.budget.settle).toHaveBeenLastCalledWith(expect.any(String), null);
});

it("uses Groq’s fixed HTTPS model and bounded multipart response", async () => {
  const transport = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ text: " Synthetic transcript " }))
    .mockResolvedValueOnce(Response.json({ text: "x".repeat(4001) }));
  const call = groqTranscriber("test-secret", transport);
  expect(await call(wave(), AbortSignal.timeout(1000))).toEqual({ code: "ok", text: "Synthetic transcript" });
  const [url, input] = transport.mock.calls[0];
  expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
  expect((input?.body as FormData).get("model")).toBe("whisper-large-v3-turbo");
  expect((input?.body as FormData).get("file")).toMatchObject({ type: "audio/wav" });
  expect(await call(wave(), AbortSignal.timeout(1000))).toEqual({ code: "provider_error" });
});
