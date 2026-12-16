import { currentEstimate } from "../engine/optimize";
import { evidenceFor, qualifies, type EvidenceIndex } from "../quality/evidence";
import { blankLine, decodeDraft, encodeDraft } from "../workload/draft";
import { modelFits, type Task, type Workload } from "../workload/workload";
import { providerNames, type Catalog, type Model } from "./schema";

export const EXPLORER_DRAFT_KEY = "tokenyield.explorer-workload";
type Quality = Workload["quality"];
export type UsageAmounts = { requests: number; input: number; output: number };
export type ExplorerFilters = { search: string; provider: Model["provider"] | ""; task: Task | ""; quality: Quality | "" };

export function filterEndpoints(catalog: Catalog, evidence: EvidenceIndex, filters: ExplorerFilters) {
  const terms = filters.search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return catalog.models.filter(model => {
    const searchable = `${model.name} ${model.apiId} ${providerNames[model.provider]} ${model.provider}`.toLowerCase();
    if ((filters.provider && filters.provider !== model.provider) || !terms.every(term => searchable.includes(term))) return false;
    if (!filters.task) return true;
    const record = evidenceFor(evidence, model, filters.task);
    return Boolean(record && (!filters.quality || qualifies(record, filters.quality)));
  });
}

export function parseUsageAmounts(values: Record<keyof UsageAmounts, string>): UsageAmounts | null {
  const { requests, input, output } = values;
  if (![requests, input, output].every(value => /^\d{1,10}$/.test(value))) return null;
  const amounts = { requests: Number(requests), input: Number(input), output: Number(output) };
  return amounts.requests <= 1_000_000_000 && amounts.input >= 1 && amounts.input <= 2_000_000 &&
    amounts.output <= 2_000_000 ? amounts : null;
}

function makeDraft(model: Model, amounts: UsageAmounts, task: Task | "", quality: Quality | "", id: string) {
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

export function encodeExplorerWorkload(model: Model, amounts: UsageAmounts, task: Task | "", quality: Quality | "", id: string) {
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
