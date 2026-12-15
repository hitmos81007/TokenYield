import { z } from "zod";

export const providerIds = ["openai", "anthropic", "google", "mistral", "deepseek", "together"] as const;
export const providerNames: Record<(typeof providerIds)[number], string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral AI",
  deepseek: "DeepSeek",
  together: "Together AI",
};

export const capabilities = ["structured", "tools", "vision"] as const;
const date = z.iso.date();
const url = z.url({ protocol: /^https$/ });
const money = z.string().regex(/^\d{1,6}(?:\.\d{1,9})?$/);
const rates = z.strictObject({ input: money, output: money });
const ttl = z.enum(["short", "long"]);
const cache = z.strictObject({
  type: z.literal("implicit"),
  read: money,
  minimumPrefix: z.int().positive().nullable(),
  trailingStandard: z.int().nonnegative().optional(),
  source: url,
}).or(z.strictObject({
  type: z.literal("explicit"),
  read: money,
  write: z.record(ttl, money),
  retention: z.record(ttl, z.string().min(1)),
  minimumPrefix: z.int().positive(),
  source: url,
}));
const batch = rates.extend({ source: url, cache: cache.nullable() });

const priceBand = z.strictObject({
  standard: rates,
  cache: cache.nullable(),
  batch: batch.nullable(),
});

const modelSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  apiId: z.string().min(1),
  name: z.string().min(1),
  developer: z.string().min(1),
  provider: z.enum(providerIds),
  status: z.enum(["active", "deprecated"]),
  position: z.enum(["flagship", "mid", "small"]),
  context: z.int().positive(),
  maxInput: z.int().positive().nullable(),
  // null when the host only publishes a combined context limit.
  maxOutput: z.int().positive().nullable(),
  capabilities: z.array(z.enum(capabilities)),
  standard: rates,
  cache: cache.nullable(),
  batch: batch.nullable(),
  longInput: priceBand.extend({ above: z.int().positive() }).nullable(),
  modeNotes: z.string().min(1),
  terms: z.string().min(1),
  pricingSource: url,
  availabilitySource: url,
});

export const catalogSchema = z.strictObject({
  version: z.string().min(1),
  checked: date,
  currency: z.literal("USD"),
  unit: z.literal("per-million-tokens"),
  models: z.array(modelSchema).min(1),
}).superRefine(({ models }, context) => {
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
    ] as const;
    for (const [invalid, message] of issues) {
      if (invalid) context.addIssue({ code: "custom", path: ["models", index], message });
    }
    ids.add(model.id);
    endpoints.add(endpoint);
  }
});

export type Catalog = z.infer<typeof catalogSchema>;
export type Model = z.infer<typeof modelSchema>;
export type Band = z.infer<typeof priceBand>;
export type Rates = z.infer<typeof rates>;
export type Retention = z.infer<typeof ttl>;

export function priceBandFor(model: Model, inputTokens: number): Band {
  return model.longInput && inputTokens > model.longInput.above ? model.longInput : model;
}
