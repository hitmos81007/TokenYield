import { createHmac, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import {
  fallbackMessages, intakeExtractionSchema, intakeRequestSchema, MAX_DESCRIPTION_BYTES, summarizeExtractionIssues,
  type FallbackCode, type IntakeResponse,
} from "../../domain/intake/schema";
import { BodyLimitError, readBoundedJson } from "./body";

export interface BudgetRepository {
  reserve(id: string, subject: string, maximum: number): Promise<"reserved" | "rate_limit" | "budget_exhausted">;
  settle(id: string, actual: number | null): Promise<boolean>;
}

export type ProviderOutputIssue =
  | "response_json" | "provider_envelope" | "finish_max_tokens" | "finish_safety" | "finish_non_stop" | "candidate_json";

export interface IntakeProvider {
  maximumMicroUsd: number;
  extract(description: string, signal: AbortSignal): Promise<{
    payload: unknown; actual: number | null;
  } & ({ failure?: "unavailable" } | { failure: "invalid_output"; issue: ProviderOutputIssue } |
    { failure: "provider_quota"; retryAfterSeconds?: number })>;
}

export interface IntakeRuntime {
  origin: string;
  hashSecret: string;
  clientIp(request: Request): string | null;
  budget: BudgetRepository;
  provider: IntakeProvider;
}

function reply(body: IntakeResponse, status: number, issue?: ProviderOutputIssue | "extraction_schema") {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (issue) headers.set("X-TokenYield-Intake-Issue", issue);
  if (body.status === "fallback" && body.retryAfterSeconds !== undefined) headers.set("Retry-After", String(body.retryAfterSeconds));
  return Response.json(body, { status, headers });
}

function fallback(code: FallbackCode, status: number, issue?: ProviderOutputIssue | "extraction_schema", retryAfterSeconds?: number) {
  if (issue) console.warn("intake.invalid_output", issue);
  return reply({ status: "fallback", code, message: fallbackMessages[code], retryAfterSeconds }, status, issue);
}

export function platformIp(request: Request, trustedVercelIngress: boolean) {
  if (!trustedVercelIngress) return null;
  const value = request.headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  const family = isIP(value);
  if (family === 4) return value;
  if (family === 6) return new URL(`http://[${value}]`).hostname.slice(1, -1);
  return null;
}

export async function handleIntake(request: Request, runtime: IntakeRuntime | null, startTimeout = () => AbortSignal.timeout(12_000)) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    (runtime && request.headers.get("origin") !== runtime.origin)) return fallback("invalid_origin", 403);
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return fallback("invalid_request", 415);
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > MAX_DESCRIPTION_BYTES)) {
    return fallback("invalid_request", 413);
  }
  let body: unknown;
  try {
    body = await readBoundedJson(request.body, MAX_DESCRIPTION_BYTES);
  } catch (error) {
    return fallback("invalid_request", error instanceof BodyLimitError ? 413 : 400);
  }
  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) return fallback("invalid_request", 400);
  if (!runtime) return fallback("ai_disabled", 503);
  const ip = runtime.clientIp(request);
  if (!ip || !Number.isSafeInteger(runtime.provider.maximumMicroUsd) ||
    runtime.provider.maximumMicroUsd <= 0 || runtime.provider.maximumMicroUsd > 5_000_000) return fallback("unavailable", 503);

  const id = randomUUID();
  const subject = createHmac("sha256", runtime.hashSecret).update(ip).digest("hex");
  let reservation: Awaited<ReturnType<BudgetRepository["reserve"]>>;
  try {
    reservation = await runtime.budget.reserve(id, subject, runtime.provider.maximumMicroUsd);
  } catch {
    return fallback("unavailable", 503);
  }
  if (reservation !== "reserved") {
    const windowMs = reservation === "rate_limit" ? 3_600_000 : 86_400_000;
    const retryAt = Math.ceil((windowMs - Date.now() % windowMs) / 1000);
    return fallback(reservation, 429, undefined, retryAt);
  }

  const timeout = startTimeout();
  const providerSignal = AbortSignal.any([timeout, request.signal]);
  let extracted: Awaited<ReturnType<IntakeProvider["extract"]>>;
  try {
    extracted = await runtime.provider.extract(parsed.data.description, providerSignal);
  } catch {
    await runtime.budget.settle(id, null).catch(() => false);
    return timeout.aborted || request.signal.aborted ? fallback("timeout", 504) : fallback("unavailable", 503);
  }

  const actual = extracted.actual;
  const usage = actual !== null && Number.isSafeInteger(actual) && actual >= 0 && actual <= runtime.provider.maximumMicroUsd ? actual : null;
  const settled = await runtime.budget.settle(id, usage).catch(() => false);
  if (!settled) return fallback("unavailable", 503);
  if (extracted.failure === "invalid_output") return fallback("invalid_output", 502, extracted.issue);
  if (extracted.failure === "provider_quota") return fallback("provider_quota", 429, undefined, extracted.retryAfterSeconds);
  if (extracted.failure) return fallback("unavailable", 503);
  if (usage === null) return fallback("unavailable", 503);
  const result = intakeExtractionSchema.safeParse(extracted.payload);
  if (!result.success) {
    const details = summarizeExtractionIssues(result.error.issues);
    const response = fallback("invalid_output", 502, "extraction_schema");
    response.headers.set("X-TokenYield-Intake-Schema", details);
    return response;
  }
  if (result.data.outcome !== "workloads") return fallback("no_workloads", 422);
  return reply({ status: "ok", lines: result.data.lines }, 200);
}
