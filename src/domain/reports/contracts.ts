import { z } from "zod";
import { omit } from "zod/mini";
import { proposalSchema } from "../engine/optimize";
import { MAX_WORKLOADS, workloadListSchema, workloadSchema } from "../workload/workload";

export const QUALITY_VERSION = "quality-2026-12-20.1";
export const slugSchema = z.string().regex(/^[A-Za-z0-9_-]{24}$/);
const version = z.string().min(1).max(80);
const money = z.string().max(80).regex(/^-?\d+(\.\d+)?$/);
const source = z.url({ protocol: /^https$/ }).max(512);

export const publishSchema = z.strictObject({
  lines: workloadListSchema,
  assumptions: z.strictObject({ proposals: z.array(proposalSchema).min(1).max(MAX_WORKLOADS), meterline: z.boolean() }),
  catalogVersion: version,
  qualityVersion: version,
  publishConsent: z.literal(true),
  idempotencyKey: z.uuid(),
}).refine(value => value.lines.length === value.assumptions.proposals.length, "Each workload requires one scenario.");

export const leadIntents = ["report_email", "call_interest", "price_drop_interest"] as const;
export const spendBands = ["under-100", "100-999", "1000-9999", "10000-plus"] as const;
export type LeadIntent = typeof leadIntents[number];
export const leadSchema = z.strictObject({
  slug: slugSchema,
  email: z.string().trim().max(254).pipe(z.email()).transform(value => value.toLowerCase()),
  company: z.string().trim().min(1).max(100).optional(),
  role: z.string().trim().min(1).max(80).optional(),
  spendBand: z.enum(spendBands).optional(),
  intent: z.enum(leadIntents),
  consent: z.literal(true),
  idempotencyKey: z.uuid(),
});

const model = z.strictObject({ id: z.string().max(100), name: z.string().max(100), source });
const waterfallRow = z.strictObject({ key: z.enum(["current", "substitution", "routing", "cache", "batch", "optimized", "commitment", "withMeterline"]),
  label: z.string().max(80), cost: money, before: money, savings: money, total: z.boolean() });
const storedWorkload = omit(workloadSchema, { id: true, name: true });
const range = z.strictObject({ low: money, high: money });

export const publicSnapshotSchema = z.strictObject({
  schemaVersion: z.literal(1), catalogVersion: version, qualityVersion: version, pricingChecked: z.iso.date(),
  current: money, optimized: money, savings: money, annual: money, reduction: money.nullable(),
  pricingRange: z.strictObject({ current: range, optimized: range, savings: range }).optional(),
  meterline: z.strictObject({ percent: z.literal(20), savings: money, spend: money }).nullable(),
  waterfall: z.array(waterfallRow).min(6).max(8),
  workloads: z.array(z.strictObject({
    original: storedWorkload, proposal: proposalSchema, model, target: model,
    strategy: z.enum(["retain", "replace", "route"]), current: money, optimized: money, savings: money,
    evidence: z.strictObject({ label: z.string(), observation: z.string(), limitation: z.string(), source }).nullable(),
    actions: z.array(z.strictObject({ label: z.string(), savings: money, source })).max(4),
  })).min(1).max(MAX_WORKLOADS),
});

export type PublicSnapshot = z.infer<typeof publicSnapshotSchema>;
export type PublishInput = z.infer<typeof publishSchema>;
export type LeadInput = z.infer<typeof leadSchema>;
export type DeliveryState = "pending" | "accepted" | "failed" | "unknown" | "delivered" | "disabled";
