import { currentEstimate } from "../engine/optimize";
import { blankLine, decodeDraft, encodeDraft } from "../workload/draft";
import { modelFits, type Task, type Workload } from "../workload/workload";
import type { UsageAmounts } from "./explorer";
import type { Catalog, Model } from "./schema";

export const EXPLORER_DRAFT_KEY = "tokenyield.explorer-workload";

function makeDraft(model: Model, amounts: UsageAmounts, task: Task | "", quality: Workload["quality"] | "", id: string) {
  return {
    ...blankLine(id, `${model.name} workload`.slice(0, 64)),
    provider: model.provider, modelId: model.id, task, quality,
    requests: String(amounts.requests), input: String(amounts.input), output: String(amounts.output), routed: "0",
  };
}

export function explorerCost(catalog: Catalog, model: Model, amounts: UsageAmounts) {
  if (model.status !== "active" || !modelFits(model, amounts.input, amounts.output, [])) return null;
  const draft = makeDraft(model, amounts, "chat", "capable", "explorer-estimate");
  return currentEstimate({ ...draft, ...amounts, task: "chat", quality: "capable", currentBilling: undefined,
    prefix: 0, batch: 0, hit: 0, routed: 0, tokenVolume: 100 }, catalog).cost;
}

export function encodeExplorerWorkload(model: Model, amounts: UsageAmounts, task: Task | "", quality: Workload["quality"] | "", id: string) {
  return encodeDraft([makeDraft(model, amounts, task, quality, id)]);
}

export function readExplorerWorkload(storage: () => Storage) {
  try {
    const raw = storage().getItem(EXPLORER_DRAFT_KEY);
    if (!raw) return null;
    const { lines, warning } = decodeDraft(raw);
    return !warning && lines.length === 1 && lines[0].modelId ? lines[0] : null;
  } catch { return null; }
}
