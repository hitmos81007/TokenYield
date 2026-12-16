import { createHmac, randomUUID } from "node:crypto";
import { z } from "zod";
import { comparisonModels, comparisonRequest, type ComparisonModel, type ModelAnswer } from "../../domain/comparison/contracts";
import { monthlyBaselineCost } from "../../domain/engine/baseline";
import type { BudgetRepository } from "../intake/service";
import { readBoundedJson } from "../intake/body";

const inputLimit = 1_048_576;
const outputLimit = 65_536;
const requestedOutput = 768;
function cost(model: ComparisonModel, input: number, output: number) {
  const rates = comparisonModels[model];
  return monthlyBaselineCost({ requestsPerMonth: 1, averageInputTokens: input, averageOutputTokens: output,
    inputPricePerMillion: rates.input, outputPricePerMillion: rates.output });
}
export const comparisonReservation = Object.keys(comparisonModels).reduce((total, id) =>
  total + cost(id as ComparisonModel, inputLimit, outputLimit + requestedOutput).mul(1_000_000).ceil().toNumber(), 0);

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
    if (!response.ok) { await response.body?.cancel(); throw new Error("Model unavailable"); }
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
type Runtime = { origin: string; secret: string; ip(request: Request): string | null;
  budget: BudgetRepository; answer: ReturnType<typeof geminiAnswer> };

const reply = (status: number, value: object) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

export async function compareAnswers(request: Request, config: Runtime | null) {
  if (!config) return reply(503, { message: "Live comparison is unavailable here. You can still validate the models directly." });
  if (request.headers.get("origin") !== config.origin || request.headers.get("sec-fetch-site") === "cross-site") return reply(403, { message: "Open the TokenYield results page to run the comparison." });
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415, { message: "Submit a JSON comparison." });
  const input = comparisonRequest.safeParse(await readBoundedJson(request.body, 4096).catch(() => null));
  if (!input.success) return reply(400, { message: "Use the supported pair, a short prompt and explicit consent." });
  const ip = config.ip(request);
  if (!ip) return reply(503, { message: "The request could not be verified." });
  const id = randomUUID();
  const subject = createHmac("sha256", config.secret).update(ip).digest("hex");
  const reserved = await config.budget.reserve(id, subject, comparisonReservation).catch(() => null);
  if (reserved !== "reserved") return reply(reserved === null ? 503 : 429,
    { message: reserved === null ? "The comparison guard is unavailable." : "The shared daily budget or a request limit prevents this comparison." });
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]);
  const pending = await Promise.allSettled([input.data.current, input.data.recommended].map(async model =>
    config.answer(model, input.data.prompt, signal)));
  const answers = pending.map(result => result.status === "fulfilled" ? result.value : null);
  const charged = answers.every(item => item?.usage) ? answers.reduce((total, item) => total +
    cost(item!.model, item!.usage!.input, item!.usage!.output + item!.usage!.thinking).mul(1_000_000).ceil().toNumber(), 0) : null;
  const settled = await config.budget.settle(id, charged).catch(() => false);
  if (!settled) return reply(503, { message: "The comparison could not verify its shared budget accounting." });
  return reply(200, { answers });
}
