import { createHmac, randomUUID } from "node:crypto";
import { comparisonRequest } from "../../domain/comparison/contracts";
import type { BudgetRepository } from "../intake/service";
import { readBoundedJson } from "../intake/body";
import { ComparisonProviderError, type ComparisonProvider } from "./provider";

type Runtime = { origin: string; secret: string; ip(request: Request): string | null;
  budget: BudgetRepository; provider: ComparisonProvider };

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
  const pair = [input.data.current, input.data.recommended] as const;
  if (!config.provider.supports(pair)) return reply(400, { code: "unsupported_pair", message: "This exact pair has no verified live adapter." });
  const reserved = await config.budget.reserve(id, subject, config.provider.reserveMicroUsd).catch(() => null);
  if (reserved === null) return reply(503, { code: "guard_unavailable", message: "The comparison guard is unavailable." });
  if (reserved !== "reserved") return reply(429, { code: reserved, message: reserved === "rate_limit"
    ? "TokenYield’s comparison request limit was reached. Try again after the UTC day changes."
    : "The shared daily budget cannot fit this pair. Try again after midnight UTC." });
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]);
  const pending = await Promise.allSettled(pair.map(model => config.provider.answer(model, input.data.prompt, signal)));
  const answers = pending.map(result => result.status === "fulfilled" ? result.value : null);
  const charges = answers.map(answer => answer ? config.provider.chargeMicroUsd(answer) : null);
  const charged = charges.every(value => value !== null) ? charges.reduce((total, value) => total + value, 0) : null;
  const failures = pending.map(result => result.status === "fulfilled"
    ? result.value.text ? null : { code: "provider_error" as const }
    : result.reason instanceof ComparisonProviderError
      ? { code: result.reason.code, retryAfterSeconds: result.reason.retryAfterSeconds }
      : { code: "provider_error" as const });
  const settled = await config.budget.settle(id, charged).catch(() => false);
  if (!settled) return reply(503, { message: "The comparison could not verify its shared budget accounting." });
  if (failures.every(Boolean)) {
    const quota = failures.find(failure => failure?.code === "provider_quota");
    const wait = quota?.retryAfterSeconds;
    return Response.json({ code: quota ? "provider_quota" : "provider_error",
      message: quota ? `Gemini’s quota was reached. ${wait ? `Try again in about ${wait} seconds.` : "Try again later."}`
        : "Neither provider response could be used. You can compare answers manually." },
      { status: quota ? 429 : 502, headers: { "Cache-Control": "no-store", ...(wait ? { "Retry-After": String(wait) } : {}) } });
  }
  return reply(200, { answers, failures });
}
