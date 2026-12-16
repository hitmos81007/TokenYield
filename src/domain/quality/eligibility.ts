import type { Model } from "../pricing/schema";
import type { Task, Workload } from "../workload/workload";
import type { Evidence, EvidenceIndex } from "./evidence";

export const tiers = ["economy", "capable", "frontier"] as const;
export const evidenceKey = (modelId: string, task: Task) => `${modelId}:${task}`;

export function evidenceFor(index: EvidenceIndex, model: Model, task: Task): Evidence | undefined {
  return index.get(evidenceKey(model.id, task));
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
