import * as z from "zod/mini";
import { tasks, type Task, type Workload } from "../workload/workload";
import type { Catalog, Model } from "../pricing/schema";

export const tiers = ["economy", "capable", "frontier"] as const;
export type Tier = (typeof tiers)[number];
const evidenceSchema = z.strictObject({
  modelId: z.string().check(z.minLength(1)),
  task: z.enum(tasks),
  tier: z.enum(tiers),
  source: z.url({ protocol: /^https$/ }),
  checked: z.iso.date(),
  observation: z.string().check(z.minLength(1)),
  limitation: z.string().check(z.minLength(1)),
  confidence: z.enum(["direct", "judgment", "proxy"]),
  routineOnly: z.optional(z.boolean()),
});

export type Evidence = z.infer<typeof evidenceSchema>;
export type EvidenceIndex = ReadonlyMap<string, Evidence>;

const key = (modelId: string, task: Task) => `${modelId}:${task}`;

export function indexEvidence(catalog: Catalog, entries: Evidence[]): EvidenceIndex {
  const validIds = new Set(catalog.models.map(model => model.id));
  const index = new Map<string, Evidence>();
  for (const entry of z.array(evidenceSchema).parse(entries)) {
    const id = key(entry.modelId, entry.task);
    if (!validIds.has(entry.modelId)) throw new Error(`Unknown evidence model: ${entry.modelId}`);
    if (index.has(id)) throw new Error(`Duplicate task evidence: ${id}`);
    index.set(id, entry);
  }
  return index;
}

export function evidenceFor(index: EvidenceIndex, model: Model, task: Task): Evidence | undefined {
  return index.get(key(model.id, task));
}

export function evidenceType(evidence: Evidence | null | undefined) {
  if (!evidence) return "No task evidence";
  if (evidence.confidence === "proxy") return "Proxy evidence";
  if (new URL(evidence.source).hostname === "artificialanalysis.ai") return "Named benchmark · exact model";
  return evidence.confidence === "judgment" ? "Provider documentation · suitability judgment" : "Provider documents this task capability";
}

export function qualifies(evidence: Evidence | undefined, quality: Workload["quality"], routineTraffic = false): evidence is Evidence {
  if (!evidence || evidence.confidence === "proxy") return false;
  if (evidence.routineOnly && !routineTraffic) return false;
  if (quality === "frontier") return evidence.tier === "frontier" && evidence.confidence === "direct";
  return tiers.indexOf(evidence.tier) >= tiers.indexOf(quality);
}
