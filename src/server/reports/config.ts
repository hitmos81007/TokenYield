import "server-only";
import { z } from "zod";
import { platformIp } from "../intake/service";
import { reportRepository } from "./repository";
import { brevoAdapter, brevoTransport } from "./email";

const origin = z.url({ protocol: /^https$/ }).refine(value => new URL(value).origin === value);
const storage = z.object({
  SUPABASE_URL: z.url({ protocol: /^https$/, hostname: /^[a-z0-9]+\.supabase\.co$/ }).refine(value => new URL(value).origin === value),
  SUPABASE_SERVICE_ROLE_KEY: z.string().regex(/^[\w-]+\.[\w-]+\.[\w-]+$/).min(40).max(4096),
  APP_BASE_URL: origin,
});
const writer = z.object({ REPORTS_ENABLED: z.literal("true"), REPORTS_INGRESS_VERIFIED: z.literal("true"), VERCEL: z.literal("1"), IP_HASH_SECRET: z.string().min(32) });
const sender = z.object({ EMAIL_ENABLED: z.literal("true"), EMAIL_SENDER_VERIFIED: z.literal("true"), EMAIL_PROVIDER: z.literal("brevo"),
  EMAIL_API_KEY: z.string().min(20), EMAIL_FROM: z.email().max(254) });

export function reportStorage(env: NodeJS.ProcessEnv = process.env) {
  const config = storage.safeParse(env);
  if (!config.success) return null;
  const data = config.data;
  // The gateway verifies the signature. Check the expected key form and role before sending it.
  try {
    const claims = JSON.parse(Buffer.from(data.SUPABASE_SERVICE_ROLE_KEY.split(".")[1], "base64url").toString("utf8"));
    if (claims?.role !== "service_role") return null;
  } catch {
    return null;
  }
  return { base: data.APP_BASE_URL, repository: reportRepository({ base: data.SUPABASE_URL, key: data.SUPABASE_SERVICE_ROLE_KEY }) };
}

export function reportRuntime(env: NodeJS.ProcessEnv = process.env) {
  const config = writer.safeParse(env);
  const database = reportStorage(env);
  if (!config.success || !database) return null;
  const mail = sender.safeParse(env);
  const alertTokenSecret = z.string().min(32).safeParse(env.PRICE_ALERT_TOKEN_SECRET);
  return {
    ...database, secret: config.data.IP_HASH_SECRET, clientIp: (request: Request) => platformIp(request, true),
    mail: mail.success ? brevoAdapter({ key: mail.data.EMAIL_API_KEY, from: mail.data.EMAIL_FROM }) : null,
    // Contact changes and catalog processing have their own release gate.
    alertTokenSecret: alertTokenSecret.success ? alertTokenSecret.data : null,
    alertMail: mail.success && alertTokenSecret.success && env.PRICE_ALERTS_ENABLED === "true" ?
      brevoTransport({ key: mail.data.EMAIL_API_KEY, from: mail.data.EMAIL_FROM }) : null,
  };
}
