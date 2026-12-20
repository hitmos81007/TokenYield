import { compareAnswers } from "@/server/comparison/service";
import { geminiComparison } from "@/server/comparison/gemini";
import { intakeRuntime } from "@/server/intake/config";

export const runtime = "nodejs";
export const maxDuration = 25;

function comparisonRuntime() {
  const env = process.env;
  if (env.MODEL_COMPARISON_ENABLED !== "true" || env.MODEL_COMPARISON_VERIFIED !== "true" ||
    env.LLM_DAILY_CAP_MICROUSD !== "1000000") return null;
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
