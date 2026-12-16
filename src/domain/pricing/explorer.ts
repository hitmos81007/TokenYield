import type { EvidenceIndex } from "../quality/evidence";
import { evidenceFor, qualifies } from "../quality/eligibility";
import type { Task, Workload } from "../workload/workload";
import { providerNames } from "./metadata";
import type { Catalog, Model } from "./schema";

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
