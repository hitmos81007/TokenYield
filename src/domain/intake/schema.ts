import { z } from "zod";
import type { JSONSchema } from "zod/v4/core";
import { catalog } from "../pricing/catalog";
import { blankLine, type Draft } from "../workload/draft";
import { workloadSchema } from "../workload/workload";

export const MAX_DESCRIPTION = 4000;
export const MAX_DESCRIPTION_BYTES = 24576;
export const MAX_INTAKE_LINES = 5;
export const MAX_PROVIDER_BYTES = 64 * 1024;

export const intakeRequestSchema = z.strictObject({
  description: z.string().trim().min(1).max(MAX_DESCRIPTION),
});

const provenance = z.enum(["provided", "inferred", "unknown"]);
const basis = z.enum(["daily-30", "weekly-52-over-12", "task-wording", "model-alias", "range", "conflict", "ambiguous", "unsupported"]);

function field<T extends z.core.$ZodType>(value: T) {
  return z.strictObject({ value: z.nullable(value), status: provenance, basis: basis.nullable() });
}

const w = workloadSchema.shape;
const fields = z.strictObject({
  name: field(z.string().trim().min(1).max(64)),
  provider: field(w.provider),
  modelId: field(z.string().min(1).max(80)),
  requests: field(w.requests), input: field(w.input), output: field(w.output),
  task: field(w.task), quality: field(w.quality), prefix: field(w.prefix), batch: field(w.batch),
});
const advanced = z.strictObject({
  hit: field(w.hit), routed: field(w.routed), tokenVolume: field(w.tokenVolume), retention: field(w.retention),
  existing: field(w.existing), required: field(w.required), observedHit: field(w.observedHit), allRoutine: field(w.allRoutine),
});
export const intakeLineSchema = z.strictObject({
  fields, advanced, candidates: z.array(z.string().min(1).max(80)).max(3),
});
const outcomes = ["workloads", "unrelated", "ambiguous"] as const;
const providerSchema = z.strictObject({
  outcome: z.enum(outcomes),
  lines: z.array(intakeLineSchema).max(MAX_INTAKE_LINES),
});

export const intakeExtractionSchema = providerSchema.superRefine(({ outcome, lines }, ctx) => {
  if ((outcome === "workloads") !== (lines.length > 0)) {
    ctx.addIssue({ code: "custom", path: ["lines"], message: "Lines are required only for a workload outcome." });
  }
  for (const [index, line] of lines.entries()) {
    for (const [group, values] of [["fields", line.fields], ["advanced", line.advanced]] as const) {
      for (const [key, cell] of Object.entries(values)) {
        const consistent = cell.status === "unknown" ? cell.value === null : cell.value !== null;
        const explained = cell.status === "provided" ? cell.basis === null : cell.status !== "inferred" || cell.basis !== null;
        const allowed = !cell.basis || (cell.status === "unknown"
          ? ["range", "conflict", "ambiguous", "unsupported"].includes(cell.basis)
          : (key === "requests" && ["daily-30", "weekly-52-over-12"].includes(cell.basis)) ||
            (key === "task" && cell.basis === "task-wording") ||
            (["provider", "modelId"].includes(key) && cell.basis === "model-alias"));
        if (!consistent || !explained || !allowed) {
          ctx.addIssue({ code: "custom", path: ["lines", index, group, key], message: "Invalid field provenance." });
        }
      }
    }
    const { provider, modelId } = line.fields;
    const active = (id: string) => catalog.models.find(model => model.id === id && model.status === "active");
    const chosen = modelId.value && active(modelId.value);
    if (modelId.value !== null && (!chosen || chosen.provider !== provider.value)) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "fields", "modelId"], message: "Unrecognized or mismatched catalog identity." });
    }
    if (new Set(line.candidates).size !== line.candidates.length ||
      (chosen && line.candidates.length > 0) ||
      line.candidates.some(id => !active(id) || (provider.value && active(id)?.provider !== provider.value))) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "candidates"], message: "Unrecognized or inconsistent catalog candidates." });
    }
  }
});

export type Extraction = z.infer<typeof intakeExtractionSchema>;
export type ExtractedLine = z.infer<typeof intakeLineSchema>;

export function summarizeExtractionIssues(issues: readonly { code: string; path: PropertyKey[] }[]) {
  // An unrecognized property name can itself contain private provider output.
  // Record only recognized schema paths and fixed issue codes.
  const safeKeys = new Set(["outcome", "lines", "fields", "advanced", "candidates",
    "value", "status", "basis", ...Object.keys(fields.shape), ...Object.keys(advanced.shape)]);
  const codes = new Set(["invalid_type", "invalid_value", "too_big", "too_small", "unrecognized_keys", "custom"]);
  return [...new Set(issues.map(({ code, path }) => {
    const field = path.map(key => typeof key === "number" ? "#" :
      typeof key === "string" && safeKeys.has(key) ? key : "?").join(".");
    return `${field || "root"}:${codes.has(code) ? code : "other"}`;
  }))].slice(0, 8).join(",");
}
function decoderShape(schema: JSONSchema._JSONSchema): JSONSchema._JSONSchema {
  if (typeof schema === "boolean") return schema;
  if (schema.anyOf?.length === 2 && schema.anyOf.some(option => option.type === "null")) {
    const value = schema.anyOf.find(option => option.type !== "null");
    if (value && typeof value.type === "string") return { ...decoderShapeObject(value), type: [value.type, "null"] };
  }
  return decoderShapeObject(schema);
}

function decoderShapeObject(schema: JSONSchema.JSONSchema): JSONSchema.JSONSchema {
  if (schema.type === "object" && schema.properties) {
    return {
      type: "object", properties: Object.fromEntries(Object.entries(schema.properties).map(([key, property]) => [key, decoderShape(property)])),
      required: schema.required, additionalProperties: false,
    };
  }
  if (schema.type === "array" && schema.items && !Array.isArray(schema.items)) {
    return { type: "array", items: decoderShape(schema.items) };
  }
  return { type: schema.type };
}

// Constrain the grammar to the response shape and its outcome discriminator.
// The full validator also enforces field enums, bounds and provenance.
const geminiShape = decoderShapeObject(z.toJSONSchema(providerSchema, { target: "draft-7" }));
export const providerResponseJsonSchema = {
  ...geminiShape,
  properties: { ...geminiShape.properties, outcome: { type: "string", enum: [...outcomes] } },
};

export const basisLabels: Record<z.infer<typeof basis>, string> = {
  "daily-30": "Daily volume × 30 days per month.",
  "weekly-52-over-12": "Weekly volume × 52 ÷ 12, rounded to the nearest request.",
  "task-wording": "Task suggested by the description.",
  "model-alias": "Mapped an alias to a catalog entry.",
  range: "A range was provided. Choose a value.",
  conflict: "Conflicting details need your decision.",
  ambiguous: "More than one interpretation is possible.",
  unsupported: "The described value is outside supported input.",
};

export function draftFromExtraction(line: ExtractedLine, id: string): Draft {
  const f = line.fields;
  const a = line.advanced;
  const base = blankLine(id, "");
  const numeric = (value: number | null, fallback = "") => value === null ? fallback : String(value);
  return {
    ...base, name: f.name.value ?? "", provider: f.provider.value ?? "", modelId: f.modelId.value ?? "",
    task: f.task.value ?? "", quality: f.quality.value ?? "", requests: numeric(f.requests.value),
    input: numeric(f.input.value), output: numeric(f.output.value), prefix: numeric(f.prefix.value), batch: numeric(f.batch.value),
    hit: numeric(a.hit.value, "0"), routed: numeric(a.routed.value, "0"), tokenVolume: numeric(a.tokenVolume.value, "100"),
    retention: a.retention.value ?? base.retention, existing: a.existing.value ?? base.existing,
    required: a.required.value ?? [], observedHit: a.observedHit.value ?? false, allRoutine: a.allRoutine.value ?? false,
  };
}

export const fallbackMessages = {
  invalid_request: "Enter a workload description of 1 to 4,000 characters.",
  invalid_origin: "Open the workload builder and try again from this site.",
  ai_disabled: "AI intake is unavailable here. Your manual workload builder is ready to use.",
  unavailable: "The intake service is temporarily unavailable. Continue manually or try again later.",
  rate_limit: "This connection reached TokenYield’s hourly intake limit. You can continue manually.",
  budget_exhausted: "TokenYield’s shared daily request or spend limit is full. You can continue manually.",
  provider_quota: "Gemini’s quota is temporarily unavailable. You can continue manually or try again later.",
  invalid_output: "The intake service returned an incomplete response. Continue manually or simplify your description.",
  no_workloads: "No clear workload was found. Include what the model does and any usage details you know, or continue manually.",
  timeout: "The intake service took too long. Your manual draft is still available.",
} as const;
export type FallbackCode = keyof typeof fallbackMessages;
export type IntakeResponse = { status: "ok"; lines: ExtractedLine[] } |
  { status: "fallback"; code: FallbackCode; message: string; retryAfterSeconds?: number };

export function intakeFallbackMessage(code: FallbackCode, retryAfterSeconds?: number) {
  const message = fallbackMessages[code] ?? fallbackMessages.unavailable;
  if (!Number.isSafeInteger(retryAfterSeconds) || !retryAfterSeconds || retryAfterSeconds < 1 || retryAfterSeconds > 604_800) return message;
  const minutes = Math.ceil(retryAfterSeconds / 60);
  if (minutes === 1) return `${message} Retry in about a minute.`;
  if (minutes < 60) return `${message} Retry in about ${minutes} minutes.`;
  const hours = Math.ceil(minutes / 60);
  return `${message} Retry in about ${hours === 1 ? "an hour" : `${hours} hours`}.`;
}
