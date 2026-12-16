import * as z from "zod/mini";
import { catalog } from "../pricing/catalog";
import { currentEstimate } from "../engine/optimize";
import { defaultRouting, findCurrentModel, MAX_WORKLOADS, workloadSchema, type Task, type Workload } from "./workload";

const numericKeys = ["requests", "input", "output", "prefix", "batch", "hit", "routed", "tokenVolume"] as const;
export type NumericKey = (typeof numericKeys)[number];
const numberText = z.string().check(z.maxLength(18));
const billingDraft = z.strictObject({
  prefix: numberText, batch: numberText, hit: numberText,
  observedHit: z.boolean(), retention: z.enum(["short", "long"]),
});
const draftLine = z.extend(workloadSchema, {
  name: z.string().check(z.maxLength(64)),
  modelId: z.string().check(z.maxLength(80)),
  provider: z.union([workloadSchema.shape.provider, z.literal("")]),
  task: z.union([workloadSchema.shape.task, z.literal("")]),
  quality: z.union([workloadSchema.shape.quality, z.literal("")]),
  currentBilling: z.optional(billingDraft),
  requests: numberText, input: numberText, output: numberText, prefix: numberText,
  batch: numberText, hit: numberText, routed: numberText, tokenVolume: numberText,
});
const draftSchema = z.strictObject({
  version: z.literal(1),
  lines: z.array(draftLine).check(
    z.minLength(1), z.maxLength(MAX_WORKLOADS), z.refine(lines => new Set(lines.map(line => line.id)).size === lines.length),
  ),
});

export type Draft = z.infer<typeof draftLine>;
export const DRAFT_KEY = "tokenyield.workloads";
export const REPORT_KEY = "tokenyield.local-report";
export const REPORT_BASELINE_NOTE = "tokenyield.local-report.baseline-updated";

export function blankLine(id: string, name: string): Draft {
  return {
    id, name, provider: "openai", modelId: "", task: "chat", quality: "capable",
    requests: "", input: "", output: "", prefix: "0", batch: "0", hit: "0",
    routed: String(defaultRouting("chat")), tokenVolume: "100", retention: "short", existing: "list", required: [], observedHit: false, allRoutine: false, sample: false,
  };
}

export function exampleLines(): Draft[] {
  const examples: Draft[] = [
    { ...blankLine("example-tickets", "Ticket classification"), modelId: "openai-astra", task: "classification",
      quality: "economy", requests: "250000", input: "2400", output: "150", prefix: "60", batch: "30", hit: "85", routed: "35", allRoutine: true },
    { ...blankLine("example-code", "Code review assistant"), provider: "anthropic", modelId: "anthropic-opus",
      task: "code", quality: "frontier", requests: "45000", input: "5400", output: "1100", prefix: "35", hit: "75", routed: "0" },
    { ...blankLine("example-summaries", "Nightly summaries"), provider: "google", modelId: "google-hydrogen",
      task: "summarisation", requests: "70000", input: "6800", output: "900", quality: "capable",
      prefix: "20", batch: "100", hit: "25", routed: "15" },
  ];
  return examples.map(line => ({ ...line, sample: true }));
}

export function encodeDraft(lines: Draft[]): string {
  return JSON.stringify(draftSchema.parse({ version: 1, lines }, { jitless: true }));
}

export function decodeDraft(raw: string | null): { lines: Draft[]; warning?: string } {
  const initial = [blankLine("workload-initial", "Workload 1")];
  if (!raw) return { lines: initial };
  try {
    if (raw.length > 60_000) throw new Error("Draft exceeds storage bound.");
    const { lines } = draftSchema.parse(JSON.parse(raw), { jitless: true });
    let removed = false;
    const sanitized = lines.map(line => {
      if (!line.modelId || (line.provider && findCurrentModel(catalog, { modelId: line.modelId, provider: line.provider }))) return line;
      removed = true;
      return { ...line, modelId: "" };
    });
    return { lines: sanitized, warning: removed ? "A saved model is unavailable. Select a current model to continue." : undefined };
  } catch {
    return { lines: initial, warning: "This saved draft was unreadable or from an incompatible version. You can start a new draft." };
  }
}

export function readDraft(storage: () => Storage, key: string) {
  try {
    return decodeDraft(storage().getItem(key));
  } catch {
    return { ...decodeDraft(null), warning: "Browser storage is unavailable. Calculations work for this page." };
  }
}

export function validateDraft(line: Draft): { workload?: Workload; cost?: ReturnType<typeof currentEstimate>["cost"]; errors: Record<string, string> } {
  const numberFrom = (value: string) => /^\d+$/.test(value) ? Number(value) : undefined;
  const numbers = Object.fromEntries(numericKeys.map(key => [key, numberFrom(line[key])]));
  const fixed = line.currentBilling;
  const result = workloadSchema.safeParse({ ...line, ...numbers, currentBilling: fixed && {
    ...fixed, prefix: numberFrom(fixed.prefix), batch: numberFrom(fixed.batch), hit: numberFrom(fixed.hit),
  } }, { jitless: true });
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path.join(".");
      errors[key] = numericKeys.includes(key as NumericKey) && numbers[key] === undefined
        ? "Enter a whole number."
        : key === "provider" || key === "task" || key === "quality" ? "Choose a value." : issue.message;
    }
    return { errors };
  }
  try {
    const { cost } = currentEstimate(result.data, catalog);
    return { workload: result.data, cost, errors };
  } catch (error) {
    errors[line.existing === "list" ? "modelId" : "existing"] = (error as Error).message;
    return { errors };
  }
}

export function billingFromDraft(line: Draft): z.infer<typeof billingDraft> {
  return line.currentBilling ?? {
    prefix: line.prefix, batch: line.batch, hit: line.hit, retention: line.retention, observedHit: line.observedHit,
  };
}

export function billingFingerprint(lines: Workload[]) {
  return JSON.stringify(lines.map(line => {
    const { id, provider, modelId, requests, input, output, existing } = line;
    const today = line.currentBilling ?? line;
    const cache = existing === "cache" || existing === "cache-batch";
    const batch = existing === "batch" || existing === "cache-batch";
    return [id, provider, modelId, requests, input, output, existing,
      cache ? [today.prefix, today.hit, today.retention, today.observedHit] : null,
      batch ? today.batch : null];
  }));
}

export function changeTask(line: Draft, task: Task): Draft {
  return { ...line, task, routed: String(defaultRouting(task)) };
}
