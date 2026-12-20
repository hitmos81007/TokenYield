import { compareAnswers } from "@/server/comparison/service";
import { geminiComparison } from "@/server/comparison/gemini";
import { intakeRuntime } from "@/server/intake/config";
import { catalog } from "@/domain/pricing/catalog";
import { comparisonModels } from "@/domain/comparison/contracts";

export const runtime = "nodejs";
export const maxDuration = 25;

function comparisonRuntime() {
  const env = process.env;
  const previewTest = env.VERCEL_ENV === "preview" && env.MODEL_COMPARISON_PREVIEW_TEST === "true";
  if (env.MODEL_COMPARISON_ENABLED !== "true" || (!previewTest && env.MODEL_COMPARISON_VERIFIED !== "true") ||
    env.LLM_DAILY_CAP_MICROUSD !== "1000000") return null;
  if (!Object.keys(comparisonModels).every(id => catalog.models.some(model => model.provider === "google" &&
    model.apiId === id && model.status === "active"))) return null;
  const intake = intakeRuntime(env, { comparison: true });
  if (!intake) return null;
  return { origin: intake.origin, secret: intake.hashSecret, ip: intake.clientIp,
    budget: intake.budget,
    provider: geminiComparison(env.LLM_API_KEY!) };
}

export function GET() {
  return Response.json({ enabled: Boolean(comparisonRuntime()) }, { headers: { "Cache-Control": "no-store" } });
}
export function POST(request: Request) {
  return compareAnswers(request, comparisonRuntime());
}
