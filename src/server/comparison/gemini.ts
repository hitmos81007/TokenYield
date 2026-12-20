import { z } from "zod";
import { comparisonModels, type ComparisonModel, type ModelAnswer } from "../../domain/comparison/contracts";
import { monthlyBaselineCost } from "../../domain/engine/baseline";
import { readBoundedJson } from "../intake/body";
import { ComparisonProviderError, type ComparisonProvider } from "./provider";

const inputLimit = 1_048_576;
const outputLimit = 65_536;
const requestedOutput = 768;
const endpoints = new Set<ComparisonModel>(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]);
export function cost(model: ComparisonModel, input: number, output: number) {
  const rates = comparisonModels[model];
  return monthlyBaselineCost({ requestsPerMonth: 1, averageInputTokens: input, averageOutputTokens: output,
    inputPricePerMillion: rates.input, outputPricePerMillion: rates.output });
}
export const comparisonReservation = [...endpoints].reduce((total, id) =>
  total + cost(id, inputLimit, outputLimit + requestedOutput).mul(1_000_000).ceil().toNumber(), 0);

const count = z.int().min(0);
const envelope = z.object({
  usageMetadata: z.object({ promptTokenCount: count.max(inputLimit), totalTokenCount: count,
    candidatesTokenCount: count.max(requestedOutput).optional(), thoughtsTokenCount: count.max(outputLimit).optional(),
    toolUsePromptTokenCount: z.literal(0).optional(),
  }).optional(),
  candidates: z.array(z.object({ finishReason: z.string(),
    content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).max(12) }).optional(),
  })).max(1).optional(),
});
export function geminiAnswer(key: string, transport = fetch) {
  return async (model: ComparisonModel, prompt: string, signal: AbortSignal): Promise<ModelAnswer> => {
    const started = performance.now();
    const response = await transport("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST", redirect: "error", cache: "no-store", signal, headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: requestedOutput, thinkingConfig: { thinkingLevel: "MINIMAL", includeThoughts: false } } }),
    });
    if (!response.ok) {
      const rawDelay = response.headers.get("retry-after");
      void response.body?.cancel().catch(() => undefined);
      const delay = rawDelay && /^\d+$/.test(rawDelay) ? Number(rawDelay) : 0;
      throw new ComparisonProviderError(response.status === 429 ? "provider_quota" : "provider_error",
        delay > 0 && delay <= 86_400 ? delay : undefined);
    }
    const value = envelope.parse(await readBoundedJson(response.body, 24_576));
    const measured = value.usageMetadata;
    const input = measured?.promptTokenCount ?? 0;
    const output = measured?.candidatesTokenCount ?? 0;
    const thinking = measured?.thoughtsTokenCount ?? 0;
    const usage = measured?.totalTokenCount === input + output + thinking ? { input, output, thinking, cost: cost(model, input, output + thinking).toFixed() } : null;
    const candidate = value.candidates?.[0];
    const text = candidate?.content?.parts.filter(part => !part.thought).map(part => part.text ?? "").join("").trim();
    return { model, latencyMs: Math.round(performance.now() - started),
      text: text && ["STOP", "MAX_TOKENS"].includes(candidate?.finishReason ?? "") ? text : null, usage };
  };
}

export function geminiComparison(key: string): ComparisonProvider {
  return {
    supports: pair => pair[0] !== pair[1] && pair.every(model => endpoints.has(model)),
    reserveMicroUsd: comparisonReservation,
    answer: geminiAnswer(key),
    chargeMicroUsd: ({ model, usage }) => usage ?
      cost(model, usage.input, usage.output + usage.thinking).mul(1_000_000).ceil().toNumber() : null,
  };
}
