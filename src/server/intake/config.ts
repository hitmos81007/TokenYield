import { z } from "zod";
import { geminiProvider, INTAKE_MODEL, MAXIMUM_RESERVATION_MICROUSD } from "./gemini";
import { supabaseBudget } from "./repository";
import { platformIp, type IntakeRuntime } from "./service";

const integer = (minimum: number, maximum: number) => z.string().regex(/^\d+$/).transform(Number).pipe(z.int().min(minimum).max(maximum));
const config = z.object({
  AI_INTAKE_ENABLED: z.literal("true"),
  AI_INTAKE_SAFETY_VERIFIED: z.literal("true"),
  VERCEL: z.literal("1"),
  APP_BASE_URL: z.url({ protocol: /^https$/ }).refine(value => new URL(value).origin === value),
  SUPABASE_URL: z.url({ protocol: /^https$/, hostname: /^[a-z0-9]+\.supabase\.co$/ }).refine(value => new URL(value).origin === value),
  SUPABASE_SERVICE_ROLE_KEY: z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/).min(40),
  IP_HASH_SECRET: z.string().min(32),
  LLM_MODEL: z.literal(INTAKE_MODEL),
  LLM_API_KEY: z.string().min(24),
  LLM_DAILY_CAP_MICROUSD: integer(MAXIMUM_RESERVATION_MICROUSD, 5_000_000),
  LLM_DAILY_REQUEST_LIMIT: integer(1, 1000),
  LLM_HOURLY_IP_LIMIT: integer(1, 30),
});

export function intakeRuntime(env: Record<string, string | undefined>): IntakeRuntime | null {
  const parsed = config.safeParse(env);
  if (!parsed.success) return null;
  const value = parsed.data;
  return {
    origin: value.APP_BASE_URL,
    hashSecret: value.IP_HASH_SECRET,
    clientIp: request => platformIp(request, value.VERCEL === "1"),
    budget: supabaseBudget({
      base: value.SUPABASE_URL, key: value.SUPABASE_SERVICE_ROLE_KEY, cap: value.LLM_DAILY_CAP_MICROUSD,
      dayLimit: value.LLM_DAILY_REQUEST_LIMIT, ipLimit: value.LLM_HOURLY_IP_LIMIT,
    }),
    provider: geminiProvider(value.LLM_API_KEY),
  };
}
