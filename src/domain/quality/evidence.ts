import * as z from "zod/mini";
import { tasks } from "../workload/rules";
import type { Catalog } from "../pricing/schema";
import { evidenceKey, tiers } from "./eligibility";

export { evidenceFor, evidenceType, qualifies, tiers } from "./eligibility";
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

export function indexEvidence(catalog: Catalog, entries: Evidence[]): EvidenceIndex {
  const validIds = new Set(catalog.models.map(model => model.id));
  const index = new Map<string, Evidence>();
  for (const entry of z.array(evidenceSchema).parse(entries)) {
    const id = evidenceKey(entry.modelId, entry.task);
    if (!validIds.has(entry.modelId)) throw new Error(`Unknown evidence model: ${entry.modelId}`);
    if (index.has(id)) throw new Error(`Duplicate task evidence: ${id}`);
    index.set(id, entry);
  }
  return index;
}
