import * as z from "zod/mini";
import { providerIds } from "./metadata";

export { providerIds, providerNames, priceBandFor } from "./metadata";

export const capabilities = ["structured", "tools", "vision"] as const;
const date = z.iso.date();
const url = z.url({ protocol: /^https$/ });
const money = z.string().check(z.regex(/^\d{1,6}(?:\.\d{1,9})?$/));
const rates = z.strictObject({ input: money, output: money });
const ttl = z.enum(["short", "long"]);
const cache = z.union([z.strictObject({
  type: z.literal("implicit"),
  read: money,
  minimumPrefix: z.nullable(z.int().check(z.positive())),
  trailingStandard: z.optional(z.int().check(z.nonnegative())),
  source: url,
}), z.strictObject({
  type: z.literal("explicit"),
  read: money,
  write: z.record(ttl, money),
  retention: z.record(ttl, z.string().check(z.minLength(1))),
  minimumPrefix: z.int().check(z.positive()),
  source: url,
})]);
const batch = z.extend(rates, { source: url, cache: z.nullable(cache) });

const priceBand = z.strictObject({
  standard: rates,
  cache: z.nullable(cache),
  batch: z.nullable(batch),
});

const modelSchema = z.strictObject({
  id: z.string().check(z.regex(/^[a-z0-9-]+$/)),
  apiId: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1)),
  developer: z.string().check(z.minLength(1)),
  provider: z.enum(providerIds),
  status: z.enum(["active", "deprecated"]),
  position: z.enum(["flagship", "mid", "small"]),
  context: z.int().check(z.positive()),
  maxInput: z.nullable(z.int().check(z.positive())),
  // null when the host only publishes a combined context limit.
  maxOutput: z.nullable(z.int().check(z.positive())),
  capabilities: z.array(z.enum(capabilities)),
  standard: rates,
  cache: z.nullable(cache),
  batch: z.nullable(batch),
  longInput: z.nullable(z.extend(priceBand, {
    above: z.int().check(z.positive()),
    alternate: z.optional(z.strictObject({ output: money, batchOutput: money, source: url })),
    primarySource: z.optional(url),
  })),
  modeNotes: z.string().check(z.minLength(1)),
  terms: z.string().check(z.minLength(1)),
  checked: z.optional(date),
  pricingSource: url,
  availabilitySource: url,
});

export const catalogSchema = z.strictObject({
  version: z.string().check(z.minLength(1)),
  checked: date,
  currency: z.literal("USD"),
  unit: z.literal("per-million-tokens"),
  models: z.array(modelSchema).check(z.minLength(1)),
}).check(z.superRefine(({ models }, context) => {
  const ids = new Set<string>();
  const endpoints = new Set<string>();
  for (const [index, model] of models.entries()) {
    const endpoint = `${model.provider}:${model.apiId}`;
    const issues = [
      [ids.has(model.id), "Duplicate internal model ID"],
      [endpoints.has(endpoint), "Duplicate API ID for this provider"],
      [new Set(model.capabilities).size !== model.capabilities.length, "Duplicate capability"],
      [model.maxOutput !== null && model.maxOutput > model.context, "Output limit exceeds context"],
      [model.maxInput !== null && model.maxInput > model.context, "Input limit exceeds context"],
      [model.longInput !== null && model.longInput.above >= model.context, "Long-context threshold exceeds context"],
      [model.cache?.minimumPrefix != null && model.cache.minimumPrefix >= model.context, "Cache prefix exceeds context"],
      [model.longInput?.cache?.minimumPrefix != null && model.longInput.cache.minimumPrefix >= model.context, "Long-context cache prefix exceeds context"],
      [model.longInput?.alternate != null && (!model.longInput.primarySource || !model.longInput.batch ||
        Number(model.longInput.alternate.output) > Number(model.longInput.standard.output) ||
        Number(model.longInput.alternate.batchOutput) > Number(model.longInput.batch.output)), "The primary disputed rates must bound the linked alternate rates"],
    ] as const;
    for (const [invalid, message] of issues) {
      if (invalid) context.addIssue({ code: "custom", path: ["models", index], message });
    }
    ids.add(model.id);
    endpoints.add(endpoint);
  }
}));

export type Catalog = z.infer<typeof catalogSchema>;
export type Model = z.infer<typeof modelSchema>;
export type Band = z.infer<typeof priceBand>;
export type Rates = z.infer<typeof rates>;
export type Retention = z.infer<typeof ttl>;
