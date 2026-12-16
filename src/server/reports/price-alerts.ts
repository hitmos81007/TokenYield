import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { CostDecimal } from "../../domain/engine/decimal";
import { catalog } from "../../domain/pricing/catalog";
import { publicSnapshotSchema, QUALITY_VERSION, slugSchema, type PublicSnapshot } from "../../domain/reports/contracts";
import { createSnapshot } from "../../domain/reports/snapshot";
import type { reportRuntime } from "./config";
import { reportSlug, requestBody, subject } from "./service";

type Runtime = NonNullable<ReturnType<typeof reportRuntime>>;
export type AlertAction = "confirm" | "unsubscribe";
const subscriptionInput = z.strictObject({ slug: slugSchema, email: z.string().trim().toLowerCase().max(254).pipe(z.email()), consent: z.literal(true) });
const tokenFormat = z.string().regex(/^[0-9a-f-]{36}\.[a-f0-9]{64}$/);
const result = z.discriminatedUnion("status", [
  z.object({ status: z.literal("send"), id: z.uuid(), delivery: z.uuid() }),
  z.object({ status: z.enum(["missing", "limited", "recorded"]) }),
]);
const batch = z.array(z.object({ id: z.uuid(), slug: slugSchema, last_version: z.string(), original: publicSnapshotSchema, previous: publicSnapshotSchema })).max(5);
const claim = z.discriminatedUnion("status", [z.object({ status: z.literal("send"), delivery: z.uuid(), email: z.email() }),
  z.object({ status: z.enum(["skip", "limited", "evaluated"]) })]);

function signature(secret: string, purpose: AlertAction, id: string) {
  return createHmac("sha256", secret).update("price-alert-v1:" + purpose + ":" + id).digest("hex");
}
export function alertToken(secret: string, purpose: AlertAction, id: string) {
  return id + "." + signature(secret, purpose, id);
}
export function alertTokenId(secret: string, purpose: AlertAction, token: unknown) {
  const parsed = tokenFormat.safeParse(token);
  if (!parsed.success) return null;
  const [id, value] = parsed.data.split(".");
  if (!z.uuid().safeParse(id).success) return null;
  return timingSafeEqual(Buffer.from(value, "hex"), Buffer.from(signature(secret, purpose, id), "hex")) ? id : null;
}

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const reply = (status: number, message: string) => Response.json({ message }, { status, headers: noStore });
function alertUrl(runtime: Runtime, action: AlertAction, id: string) {
  if (!runtime.alertTokenSecret) throw new Error("Price-alert links are unavailable");
  // The fragment never reaches HTTP access logs or the referrer. A user action submits it.
  return new URL("/alerts/" + action + "#" + alertToken(runtime.alertTokenSecret, action, id), runtime.base).href;
}
async function dispatch(runtime: Runtime, delivery: string, recipient: string, message: { subject: string; text: string }) {
  if (!runtime.alertMail) throw new Error("Price-alert email unavailable");
  const permitted = await runtime.repository.rpc("price_delivery_allowed", { p_id: delivery });
  const sent = permitted === true ? await runtime.alertMail(delivery, recipient, message) : { state: "failed" as const, messageId: null };
  const committed = await runtime.repository.rpc("finish_price_delivery", { p_id: delivery, p_state: sent.state, p_message: sent.messageId }).catch(() => false);
  return committed === true ? sent.state : "unknown";
}
export async function subscribe(request: Request, runtime: Runtime | null) {
  if (!runtime?.alertMail) return reply(503, "Price-alert subscription is unavailable here.");
  const parsed = await requestBody(request, runtime, 1024);
  if (parsed instanceof Response) return parsed;
  const fields = subscriptionInput.safeParse(parsed.input);
  if (!fields.success) return reply(400, "Enter a valid email and opt in to notifications.");
  const { slug, email } = fields.data;
  try {
    const saved = result.parse(await runtime.repository.rpc("start_price_subscription", { p_slug: slug, p_email: email,
      p_subject: subject(runtime.secret, "price-alert", parsed.ip), p_recipient: subject(runtime.secret, "recipient", email) }));
    if (saved.status === "missing") return reply(404, "That shared report is unavailable.");
    if (saved.status === "limited") return reply(429, "The notification quota is full. Please try another day.");
    if (saved.status === "send") {
      await dispatch(runtime, saved.delivery, email, { subject: "Confirm your TokenYield price alerts",
        text: "Confirm these price-change emails within 24 hours:\n" + alertUrl(runtime, "confirm", saved.id) +
          "\n\nThis is limited to the selected report and verified catalog updates. If you did not request it, ignore this message." });
    }
    return reply(200, "If a confirmation was issued, open it to activate price alerts for this report. Existing subscriptions do not send another confirmation.");
  } catch { return reply(503, "TokenYield could not verify the notification request."); }
}

export async function manageAlert(request: Request, runtime: Runtime | null, action: AlertAction) {
  const parsed = await requestBody(request, runtime, 512);
  if (parsed instanceof Response) return parsed;
  if (!parsed.runtime.alertTokenSecret) return reply(503, "Price-alert management is unavailable.");
  const fields = z.strictObject({ token: tokenFormat }).safeParse(parsed.input);
  const id = alertTokenId(parsed.runtime.alertTokenSecret, action, fields.success ? fields.data.token : null);
  if (!id) return reply(400, "This price-alert link is invalid.");
  try {
    const result = z.object({ sample: z.boolean() }).nullable().parse(
      await parsed.runtime.repository.rpc("manage_price_subscription", { p_id: id, p_confirm: action === "confirm" }));
    if (!result) return reply(404, "This subscription is unavailable or the confirmation expired.");
    return Response.json({ sample: result.sample, message: action === "confirm" ? "Price alerts are active for this report." :
      "You are unsubscribed from these price alerts." }, { headers: noStore });
  } catch { return reply(503, "Price-alert storage is unavailable."); }
}

export function repriceSnapshot(original: PublicSnapshot) {
  return createSnapshot({ lines: original.workloads.map(({ original: line }, index) => ({ ...line, id: "alert-" + index, name: "Workload " + (index + 1) })),
    assumptions: { proposals: original.workloads.map(line => line.proposal), meterline: original.meterline !== null },
    catalogVersion: catalog.version, qualityVersion: QUALITY_VERSION, idempotencyKey: "00000000-0000-4000-8000-000000000000", publishConsent: true });
}

export function hasMeaningfulChange(previous: PublicSnapshot, updated: PublicSnapshot) {
  return new CostDecimal(updated.savings).minus(previous.savings).abs().gte(1);
}

export async function processPriceAlerts(runtime: Runtime, after: string | null) {
  if (!runtime.alertMail) throw new Error("Alerts disabled");
  const page = batch.parse(await runtime.repository.rpc("list_price_subscriptions", { p_version: catalog.version, p_after: after }, 1_500_000));
  const totals = { evaluated: 0, accepted: 0, unknown: 0, failed: 0, deferred: 0 };
  for (const saved of page) {
    let updated;
    try { updated = repriceSnapshot(saved.original); }
    catch { totals.deferred++; continue; }
    const slug = reportSlug();
    const notify = hasMeaningfulChange(saved.previous, updated);
    const next = claim.parse(await runtime.repository.rpc("claim_price_notification", { p_id: saved.id, p_version: catalog.version,
      p_previous: saved.last_version, p_slug: slug, p_snapshot: updated, p_notify: notify }));
    if (next.status === "limited") totals.deferred++;
    if (next.status === "evaluated") totals.evaluated++;
    if (next.status !== "send") continue;
    const verified = await runtime.repository.read(slug).catch(() => null);
    if (verified?.snapshot.catalogVersion !== catalog.version) {
      await runtime.repository.rpc("finish_price_delivery", { p_id: next.delivery, p_state: "failed", p_message: null });
      totals.failed++;
      continue;
    }
    const oldPrice = new CostDecimal(saved.previous.savings).toFixed(2);
    const newPrice = new CostDecimal(updated.savings).toFixed(2);
    const state = await dispatch(runtime, next.delivery, next.email, { subject: "Your TokenYield savings estimate changed",
      text: "A verified pricing update changed potential monthly savings from $" + oldPrice + " to $" + newPrice +
        ". Estimates reuse your original workload assumptions.\n\nUpdated report: " + new URL("/r/" + slug, runtime.base).href +
        "\nOriginal report: " + new URL("/r/" + saved.slug, runtime.base).href +
        "\nUnsubscribe: " + alertUrl(runtime, "unsubscribe", saved.id) });
    totals[state]++;
  }
  return { ...totals, catalog: catalog.version, nextAfter: page.length === 5 ? page.at(-1)!.id : null };
}
