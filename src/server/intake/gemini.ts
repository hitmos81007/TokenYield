import { z } from "zod";
import { INTAKE_CATALOG, INTAKE_SYSTEM_PROMPT, intakeUserPrompt } from "../../domain/intake/prompt";
import { MAX_PROVIDER_BYTES, providerResponseJsonSchema } from "../../domain/intake/schema";
import { readBoundedJson } from "./body";
import type { IntakeProvider } from "./service";

export const INTAKE_MODEL = "gemini-3.5-flash-lite";
export const MAX_OUTPUT_TOKENS = 4096;
const MODEL_INPUT_LIMIT = 1_048_576;
const MODEL_OUTPUT_LIMIT = 65_536;
// $0.30 and $2.50 per 1M tokens. Reserve model maxima even if reasoning
// is counted separately from the requested cap. A cached read is billed
// conservatively at the full prompt rate here.
const cost = (input: number, output: number) => Math.ceil((3 * input + 25 * output) / 10);
export const MAXIMUM_RESERVATION_MICROUSD = cost(MODEL_INPUT_LIMIT, MODEL_OUTPUT_LIMIT + MAX_OUTPUT_TOKENS);
const usage = z.object({
  promptTokenCount: z.int().min(0).max(MODEL_INPUT_LIMIT),
  candidatesTokenCount: z.int().min(0).max(MAX_OUTPUT_TOKENS).optional(),
  thoughtsTokenCount: z.int().min(0).max(MODEL_OUTPUT_LIMIT).optional(),
  toolUsePromptTokenCount: z.literal(0).optional(),
  totalTokenCount: z.int().min(0),
});
const reply = z.object({
  usageMetadata: z.unknown().optional(),
  candidates: z.array(z.object({
    finishReason: z.string(),
    content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).max(16) }).optional(),
  })).max(1).optional(),
});

const quotaDetails = z.object({ error: z.object({ details: z.array(z.unknown()).max(16) }) });
const retryInfo = z.object({ "@type": z.literal("type.googleapis.com/google.rpc.RetryInfo"), retryDelay: z.string().regex(/^\d{1,6}(?:\.\d{1,9})?s$/) });

async function quotaRetryAfter(response: Response) {
  const header = response.headers.get("Retry-After")?.trim();
  const validDelay = (seconds: number) => Number.isSafeInteger(seconds) && seconds > 0 && seconds <= 604_800;
  if (header) {
    const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000);
    if (validDelay(seconds)) {
      void response.body?.cancel().catch(() => undefined);
      return seconds;
    }
  }
  const parsed = quotaDetails.safeParse(await readBoundedJson(response.body, 8192).catch(() => null));
  if (!parsed.success) return undefined;
  for (const detail of parsed.data.error.details) {
    const retry = retryInfo.safeParse(detail);
    if (!retry.success) continue;
    const seconds = Math.ceil(Number(retry.data.retryDelay.slice(0, -1)));
    if (validDelay(seconds)) return seconds;
  }
}

function measuredCost(value: unknown) {
  const result = usage.safeParse(value);
  if (!result.success) return null;
  const data = result.data;
  const output = (data.candidatesTokenCount ?? 0) + (data.thoughtsTokenCount ?? 0);
  if (data.totalTokenCount !== data.promptTokenCount + output) return null;
  return cost(data.promptTokenCount, output);
}

export function geminiProvider(key: string, transport = fetch): IntakeProvider {
  return {
    maximumMicroUsd: MAXIMUM_RESERVATION_MICROUSD,
    async extract(description, signal) {
      const response = await transport(`https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL}:generateContent`, {
        method: "POST", redirect: "error", cache: "no-store", signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${INTAKE_SYSTEM_PROMPT}\n\nCatalog\n${INTAKE_CATALOG}` }] },
          contents: [{ role: "user", parts: [{ text: intakeUserPrompt(description) }] }],
          generationConfig: {
            candidateCount: 1, maxOutputTokens: MAX_OUTPUT_TOKENS,
            responseMimeType: "application/json", responseJsonSchema: providerResponseJsonSchema,
            thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false },
          },
        }),
      });
      if (response.status === 429) {
        const retryAfterSeconds = await quotaRetryAfter(response);
        signal.throwIfAborted();
        return { payload: null, actual: null, failure: "provider_quota", retryAfterSeconds };
      }
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        return { payload: null, actual: null, failure: "unavailable" };
      }
      let raw: unknown;
      try {
        raw = await readBoundedJson(response.body, MAX_PROVIDER_BYTES);
      } catch {
        signal.throwIfAborted();
        return { payload: null, actual: null, failure: "invalid_output", issue: "response_json" };
      }
      signal.throwIfAborted();
      const envelope = reply.safeParse(raw);
      const actual = envelope.success ? measuredCost(envelope.data.usageMetadata) : null;
      const candidate = envelope.success ? envelope.data.candidates?.[0] : undefined;
      const parts = candidate?.content?.parts;
      if (!candidate) return { payload: null, actual, failure: "invalid_output", issue: "provider_envelope" };
      if (candidate.finishReason !== "STOP") {
        const issue = candidate.finishReason === "MAX_TOKENS" ? "finish_max_tokens" :
          candidate.finishReason === "SAFETY" ? "finish_safety" : "finish_non_stop";
        return { payload: null, actual, failure: "invalid_output", issue };
      }
      if (!parts?.length || parts.some(part => part.thought || !part.text)) {
        return { payload: null, actual, failure: "invalid_output", issue: "provider_envelope" };
      }
      try {
        return { payload: JSON.parse(parts.map(part => part.text).join("")) as unknown, actual };
      } catch {
        return { payload: null, actual, failure: "invalid_output", issue: "candidate_json" };
      }
    },
  };
}
