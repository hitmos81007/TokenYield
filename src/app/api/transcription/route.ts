import { sharedBudgetRuntime } from "@/server/intake/config";
import { groqTranscriber, transcribeRecording } from "@/server/transcription/service";

export const runtime = "nodejs";
export const maxDuration = 25;

function transcriptionRuntime() {
  const env = process.env;
  const key = env.GROQ_TRANSCRIPTION_API_KEY;
  const protectedTest = env.VERCEL_ENV === "preview" && env.TRANSCRIPTION_PREVIEW_TEST === "true";
  if (env.TRANSCRIPTION_ENABLED !== "true" || (!protectedTest && env.TRANSCRIPTION_VERIFIED !== "true") ||
    env.LLM_DAILY_CAP_MICROUSD !== "1000000" || !key || key.length < 24) return null;
  const guards = sharedBudgetRuntime(env, { transcription: true });
  if (!guards) return null;
  return { origin: guards.origin, secret: guards.hashSecret, ip: guards.clientIp, budget: guards.budget,
    transcribe: groqTranscriber(key) };
}

export function GET() {
  return Response.json({ enabled: Boolean(transcriptionRuntime()) }, { headers: { "Cache-Control": "no-store" } });
}

export function POST(request: Request) {
  return transcribeRecording(request, transcriptionRuntime());
}
