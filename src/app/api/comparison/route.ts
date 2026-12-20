import { compareAnswers } from "@/server/comparison/service";
import { geminiComparison } from "@/server/comparison/gemini";
import { intakeRuntime } from "@/server/intake/config";
import { supabaseBudget } from "@/server/intake/repository";

export const runtime = "nodejs";
export const maxDuration = 25;

function comparisonRuntime() {
  const env = process.env;
  if (env.MODEL_COMPARISON_ENABLED !== "true" || env.MODEL_COMPARISON_VERIFIED !== "true" ||
    env.LLM_DAILY_CAP_MICROUSD !== "1000000") return null;
  const intake = intakeRuntime(env);
  if (!intake) return null;
  return { origin: intake.origin, secret: intake.hashSecret, ip: intake.clientIp,
    budget: supabaseBudget({ base: env.SUPABASE_URL!, key: env.SUPABASE_SERVICE_ROLE_KEY!, cap: 1_000_000,
      dayLimit: Number(env.LLM_DAILY_REQUEST_LIMIT), ipLimit: Number(env.LLM_HOURLY_IP_LIMIT), comparison: true }),
    provider: geminiComparison(env.LLM_API_KEY!) };
}

export function GET() {
  return Response.json({ enabled: Boolean(comparisonRuntime()) }, { headers: { "Cache-Control": "no-store" } });
}
export function POST(request: Request) {
  return compareAnswers(request, comparisonRuntime());
}
