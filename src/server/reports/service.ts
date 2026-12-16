import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { catalog } from "../../domain/pricing/catalog";
import { leadSchema, publishSchema, QUALITY_VERSION } from "../../domain/reports/contracts";
import { createSnapshot, sanitizedLines } from "../../domain/reports/snapshot";
import { BodyLimitError, readBoundedJson } from "../intake/body";
import type { reportRuntime } from "./config";

type Runtime = NonNullable<ReturnType<typeof reportRuntime>>;
const errors = {
  invalid_request: [400, "Check the submitted fields and try again."],
  invalid_origin: [403, "Submit the form from the TokenYield report page."],
  missing: [404, "That shared report is unavailable."],
  conflict: [409, "This request no longer matches. Review the report and submit again."],
  stale_catalog: [409, "Prices or quality evidence changed. Reload and review the new estimate before sharing."],
  too_large: [413, "The request exceeded the allowed size."],
  wrong_type: [415, "This form requires a JSON request."],
  limited: [429, "Too many requests. Wait before trying again."],
  unavailable: [503, "Report services are temporarily unavailable. Your private results still work."],
  email_disabled: [503, "Report email is unavailable. You can still use the share link."],
} as const;

const json = (result: object, status: number) => Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
function error(code: keyof typeof errors) {
  const [status, message] = errors[code];
  return json({ code, message, requestId: randomUUID() }, status);
}

export function reportSlug() {
  return randomBytes(18).toString("base64url");
}

const hash = (value: object) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const subject = (secret: string, namespace: string, value: string) => createHmac("sha256", secret).update(`${namespace}:${value}`).digest("hex");

export async function requestBody(request: Request, runtime: Runtime | null, limit: number) {
  if (!runtime) return error("unavailable");
  if (request.headers.get("origin") !== runtime.base || request.headers.get("sec-fetch-site") === "cross-site") return error("invalid_origin");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error("wrong_type");
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) return error("too_large");
  const ip = runtime.clientIp(request);
  if (!ip) return error("unavailable");
  try {
    return { ip, input: await readBoundedJson(request.body, limit), runtime };
  } catch (cause) {
    return error(cause instanceof BodyLimitError ? "too_large" : "invalid_request");
  }
}

export async function handlePublish(request: Request, config: Runtime | null) {
  const parsed = await requestBody(request, config, 32_768);
  if (parsed instanceof Response) return parsed;
  const { runtime, ip } = parsed;
  const result = publishSchema.safeParse(parsed.input);
  if (!result.success) return error("invalid_request");
  const input = result.data;
  if (input.catalogVersion !== catalog.version || input.qualityVersion !== QUALITY_VERSION) return error("stale_catalog");
  let snapshot;
  try {
    snapshot = createSnapshot(input);
  } catch {
    return error("invalid_request");
  }
  try {
    const { idempotencyKey, ...fields } = input;
    const saved = await runtime.repository.publish(idempotencyKey, hash({ ...fields, lines: sanitizedLines(fields.lines) }),
      reportSlug(), snapshot, subject(runtime.secret, "publish", ip));
    if (saved.status !== "ok") return error(saved.status);
    return json({ slug: saved.slug, createdAt: saved.createdAt, url: new URL(`/r/${saved.slug}`, runtime.base).href }, 200);
  } catch {
    return error("unavailable");
  }
}

export async function handleLead(request: Request, config: Runtime | null) {
  const parsed = await requestBody(request, config, 4096);
  if (parsed instanceof Response) return parsed;
  const { runtime, ip } = parsed;
  const result = leadSchema.safeParse(parsed.input);
  if (!result.success) return error("invalid_request");
  const input = result.data;
  if (input.intent === "report_email" && !runtime.mail) return error("email_disabled");
  const url = new URL(`/r/${input.slug}`, runtime.base);
  try {
    const saved = await runtime.repository.register(input, subject(runtime.secret, "lead-request", JSON.stringify(input)),
      subject(runtime.secret, "lead-ip", ip), subject(runtime.secret, "recipient", input.email));
    if (saved.status === "invalid") return error("invalid_request");
    if (saved.status === "missing" || saved.status === "limited" || saved.status === "conflict") return error(saved.status);
    if (saved.status === "duplicate") return json({ status: "recorded", emailStatus: "unchanged", reportUrl: url.href }, 200);
    if (saved.status === "recorded") return json({ status: "recorded", emailStatus: saved.state, reportUrl: url.href }, 200);
    if (!runtime.mail) return error("unavailable");
    const delivery = await runtime.mail(saved.deliveryId, input.email, saved.snapshot, url).catch(() => ({ state: "unknown", messageId: null } as const));
    const committed = await runtime.repository.finish(saved.deliveryId, delivery).catch(() => false);
    return json({ status: "recorded", emailStatus: committed ? delivery.state : "unknown", reportUrl: url.href }, 200);
  } catch {
    return error("unavailable");
  }
}
