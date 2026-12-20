import { intakeRuntime } from "@/server/intake/config";
import { supabaseBudget } from "@/server/intake/repository";
import { groqTranscriber, transcribeRecording } from "@/server/transcription/service";

export const runtime = "nodejs";
export const maxDuration = 25;

function transcriptionRuntime() {
  const env = process.env;
  const key = env.GROQ_TRANSCRIPTION_API_KEY;
  if (env.TRANSCRIPTION_ENABLED !== "true" || env.TRANSCRIPTION_VERIFIED !== "true" ||
    env.LLM_DAILY_CAP_MICROUSD !== "1000000" || !key || key.length < 24) return null;
  const intake = intakeRuntime(env);
  if (!intake) return null;
  return { origin: intake.origin, secret: intake.hashSecret, ip: intake.clientIp,
    budget: supabaseBudget({ base: env.SUPABASE_URL!, key: env.SUPABASE_SERVICE_ROLE_KEY!, cap: 1_000_000,
      dayLimit: Number(env.LLM_DAILY_REQUEST_LIMIT), ipLimit: Number(env.LLM_HOURLY_IP_LIMIT), transcription: true }),
    transcribe: groqTranscriber(key) };
}

export function GET() {
  return Response.json({ enabled: Boolean(transcriptionRuntime()) }, { headers: { "Cache-Control": "no-store" } });
}

export function POST(request: Request) {
  return transcribeRecording(request, transcriptionRuntime());
}
