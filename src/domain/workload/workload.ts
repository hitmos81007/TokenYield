import { z } from "zod";
import { capabilities, providerIds, type Catalog, type Model } from "../pricing/schema";

export const tasks = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export const requirements = ["frontier", "capable", "economy"] as const;
export const taskLabels = {
  chat: "Chat", classification: "Classification / extraction", summarisation: "Summarisation",
  code: "Code generation", rag: "RAG / Q&A", agentic: "Agentic / multi-step",
} satisfies Record<(typeof tasks)[number], string>;
export const qualityLabels = {
  frontier: "Must stay frontier", capable: "Good enough is fine", economy: "Cheapest that works",
} satisfies Record<(typeof requirements)[number], string>;

export const MAX_WORKLOADS = 20;
const percent = z.int().min(0).max(100);
export const currentBillingSchema = z.strictObject({
  prefix: percent, batch: percent, hit: percent,
  observedHit: z.boolean(), retention: z.enum(["short", "long"]),
});

export const workloadSchema = z.strictObject({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1, "Enter a workload name").max(64),
  provider: z.enum(providerIds),
  modelId: z.string().min(1, "Select a model"),
  requests: z.int().min(0).max(1_000_000_000),
  input: z.int().min(1).max(2_000_000),
  output: z.int().min(0).max(2_000_000),
  task: z.enum(tasks),
  quality: z.enum(requirements),
  prefix: percent,
  batch: percent,
  hit: percent,
  observedHit: z.boolean(),
  routed: percent,
  allRoutine: z.boolean(),
  sample: z.boolean(),
  tokenVolume: z.int().min(50).max(300),
  retention: z.enum(["short", "long"]),
  existing: z.enum(["list", "cache", "batch", "cache-batch"]),
  currentBilling: currentBillingSchema.optional(),
  required: z.array(z.enum(capabilities)).max(3),
});

export type Workload = z.infer<typeof workloadSchema>;
export type Task = Workload["task"];
export const workloadListSchema = z.array(workloadSchema).min(1).max(MAX_WORKLOADS)
  .refine(lines => new Set(lines.map(line => line.id)).size === lines.length, "Workload IDs must be unique");

export function findCurrentModel(catalog: Catalog, line: Pick<Workload, "modelId" | "provider">): Model | undefined {
  return catalog.models.find(model => model.id === line.modelId && model.provider === line.provider && model.status === "active");
}

export function modelFits(model: Model, input: number, output: number, required: Workload["required"]): boolean {
  return input + output <= model.context && (model.maxInput === null || input <= model.maxInput) &&
    (model.maxOutput === null || output <= model.maxOutput) &&
    required.every(capability => model.capabilities.includes(capability));
}

export function defaultRouting(task: Task): number {
  if (task === "classification") return 35;
  if (task === "chat" || task === "summarisation") return 15;
  return 0;
}

export function routingReason(task: Task): string {
  if (task === "classification") return "35% starting assumption for repetitive, well-defined labels and extraction. Validate the share on your own traffic.";
  if (task === "chat" || task === "summarisation") return "15% starting assumption for routine replies or short summaries. Validate the share on your own traffic.";
  return "Defaults to 0% because easy requests are harder to identify reliably for this task. Change it only if you can validate a split.";
}
