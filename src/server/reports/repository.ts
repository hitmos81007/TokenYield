import { z } from "zod";
import { publicSnapshotSchema, slugSchema, type LeadInput, type PublicSnapshot } from "../../domain/reports/contracts";
import { readBoundedJson } from "../intake/body";

const status = <T extends string>(value: T) => z.object({ status: z.literal(value) });
const date = z.iso.datetime({ offset: true });
const published = z.discriminatedUnion("status", [status("ok").extend({ slug: slugSchema, createdAt: date }), status("limited"), status("conflict")]);
const registered = z.discriminatedUnion("status", [
  status("send").extend({ deliveryId: z.uuid(), snapshot: publicSnapshotSchema }),
  status("recorded").extend({ state: z.enum(["pending", "accepted", "failed", "unknown", "delivered", "disabled"]) }),
  status("missing"), status("limited"), status("invalid"), status("conflict"), status("duplicate"),
]);
const stored = z.strictObject({ snapshot: publicSnapshotSchema, createdAt: date }).nullable();

export type ProviderResult = { state: "accepted"; messageId: string } | { state: "failed" | "unknown"; messageId: null };

export function reportRepository(config: { base: string; key: string }, transport = fetch) {
  async function rpc(name: string, parameters: object, maximumBytes = 160_000) {
    const response = await transport(new URL(`/rest/v1/rpc/${name}`, config.base), {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(parameters),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw new Error("Report storage is unavailable.");
    }
    return readBoundedJson(response.body, maximumBytes);
  }

  return {
    rpc,
    async publish(key: string, hash: string, slug: string, snapshot: PublicSnapshot, subject: string) {
      return published.parse(await rpc("publish_report", { p_key: key, p_hash: hash, p_slug: slug, p_snapshot: snapshot, p_subject: subject }));
    },
    async read(slug: string) {
      return stored.parse(await rpc("read_public_report", { p_slug: slug }));
    },
    async register(input: LeadInput, hash: string, ip: string, recipient: string) {
      const { slug, idempotencyKey, email, company, role, spendBand, intent } = input;
      return registered.parse(await rpc("create_report_lead", {
        p_key: idempotencyKey, p_hash: hash, p_slug: slug, p_email: email, p_company: company ?? null, p_role: role ?? null,
        p_band: spendBand ?? null, p_intent: intent, p_ip: ip, p_recipient: recipient, p_send: intent === "report_email",
      }));
    },
    async finish(delivery: string, result: ProviderResult) {
      return z.boolean().parse(await rpc("finish_report_delivery", { p_id: delivery, p_state: result.state, p_message: result.messageId }));
    },
  };
}

export type ReportRepository = ReturnType<typeof reportRepository>;
