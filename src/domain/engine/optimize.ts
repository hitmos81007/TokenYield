import { CostDecimal as D } from "./baseline";
import { meetsCacheMinimum, pricePlacement, type Placement, type Segment } from "./segments";
import { priceBandFor, type Catalog, type Model } from "../pricing/schema";
import { evidenceFor, qualifies, type EvidenceIndex } from "../quality/evidence";
import { findCurrentModel, modelFits, workloadListSchema, workloadSchema, type Workload } from "../workload/workload";

const rank = { small: 0, mid: 1, flagship: 2 };
const modes = [[false, false], [true, false], [false, true], [true, true]] as const;
export const METERLINE_PERCENT = 20;

function sum(values: InstanceType<typeof D>[]) {
  return values.reduce((total, value) => total.plus(value), new D(0));
}

function priced(placements: Placement[], line: Workload, cache: boolean, batch: boolean) {
  const segments = placements.flatMap(placement => pricePlacement(placement, line, cache, batch));
  return { segments, cost: sum(segments.map(segment => segment.cost)) };
}

export function currentEstimate(lineInput: Workload, catalog: Catalog) {
  const line = workloadSchema.parse(lineInput);
  const model = findCurrentModel(catalog, line);
  if (!model) throw new Error("Select an active model for the chosen provider.");
  if (!modelFits(model, line.input, line.output, line.required)) {
    throw new Error("The current model cannot fit these tokens or meet the selected capability requirements.");
  }
  const band = priceBandFor(model, line.input);
  const cache = line.existing === "cache" || line.existing === "cache-batch";
  const batch = line.existing === "batch" || line.existing === "cache-batch";
  if (cache && !meetsCacheMinimum(band.cache, line.input, line)) {
    throw new Error("Current caching needs a supported mode and an eligible prefix. An unpublished minimum requires observed hits.");
  }
  if (batch && (!band.batch || line.batch === 0)) {
    throw new Error("Current batching needs a documented batch rate and a positive eligible share.");
  }
  if (line.existing === "cache-batch" && !meetsCacheMinimum(band.batch?.cache ?? null, line.input, line)) {
    throw new Error("Combined current cache and batch use needs verified pricing for both in the same segment.");
  }
  const placement = { model, requests: new D(line.requests), input: line.input, output: line.output };
  return { line, placement, ...priced([placement], line, cache, batch) };
}

function cheapestPlan(placements: Placement[], line: Workload) {
  const list = priced(placements, line, false, false);
  let best = { ...list, listCost: list.cost, cacheCost: list.cost };
  for (const [cache, batch] of modes.slice(1)) {
    const plan = priced(placements, line, cache, batch);
    if (plan.cost.lt(best.cost)) {
      best = { ...plan, listCost: list.cost, cacheCost: cache ? priced(placements, line, true, false).cost : list.cost };
    }
  }
  return best;
}

const stage = (label: string, before: InstanceType<typeof D>, after: InstanceType<typeof D>) => ({
  label, cost: after, savings: before.minus(after),
});

function compareOptions(
  a: { cost: InstanceType<typeof D>; model: Model; evidence: { confidence: string } },
  b: { cost: InstanceType<typeof D>; model: Model; evidence: { confidence: string } },
) {
  return a.cost.cmp(b.cost) ||
    Number(b.evidence.confidence === "direct") - Number(a.evidence.confidence === "direct") ||
    (a.model.id < b.model.id ? -1 : a.model.id > b.model.id ? 1 : 0);
}

export function optimizeLine(line: Workload, catalog: Catalog, evidence: EvidenceIndex) {
  const current = currentEstimate(line, catalog);
  const original = current.placement;
  const sourceEvidence = evidenceFor(evidence, original.model, line.task);
  const candidatePlans = catalog.models.flatMap(model => {
    if (model.id === original.model.id || model.status !== "active") return [];
    const assessment = evidenceFor(evidence, model, line.task);
    // Round the estimated per-request token volume up for candidate capacity and billing bands.
    const input = Math.ceil(line.input * line.tokenVolume / 100);
    const output = Math.ceil(line.output * line.tokenVolume / 100);
    if (!qualifies(assessment, line.quality, true) || !modelFits(model, input, output, line.required)) return [];
    const placement = { model, input, output, requests: original.requests };
    return [{ model, evidence: assessment, placement, ...cheapestPlan([placement], line) }];
  }).sort(compareOptions);
  const eligible = candidatePlans.filter(candidate => qualifies(candidate.evidence, line.quality, line.allRoutine));
  const currentEligible = qualifies(sourceEvidence, line.quality, line.allRoutine);

  const retain = { ...cheapestPlan([original], line), strategy: "retain" as const, target: original.model };
  let selected: ReturnType<typeof cheapestPlan> & { strategy: "retain" | "replace" | "route"; target: Model } = {
    strategy: "retain", target: original.model, segments: current.segments, cost: current.cost,
    listCost: current.cost, cacheCost: current.cost,
  };
  if (retain.cost.lt(selected.cost)) selected = retain;
  for (const candidate of eligible) {
    if (candidate.cost.lt(selected.cost)) selected = { ...candidate, strategy: "replace", target: candidate.model };
  }
  for (const candidate of candidatePlans) {
    if (!currentEligible || line.routed === 0 || rank[candidate.model.position] >= rank[original.model.position]) {
      continue;
    }
    const routed = original.requests.mul(line.routed).div(100);
    const plan = cheapestPlan([
      { ...original, requests: original.requests.minus(routed) },
      { ...candidate.placement, requests: routed },
    ], line);
    if (plan.cost.lt(selected.cost)) selected = { ...plan, strategy: "route", target: candidate.model };
  }

  const label = selected.strategy === "route" ? "Routing" : selected.strategy === "replace" ? "Model substitution" : "Retain model";
  const steps = [
    stage("Select strategy", current.cost, selected.listCost),
    stage("Prompt caching", selected.listCost, selected.cacheCost),
    stage("Batch processing", selected.cacheCost, selected.cost),
  ];
  const warnings: string[] = [];
  if (!currentEligible) warnings.push("Evidence for the current model falls short of the selected quality requirement. Retaining it preserves your baseline. Mixed routing requires evidence for both models.");
  if (eligible.length === 0) warnings.push("No full-model replacement meets the available evidence, quality, context and capability filters.");
  if (eligible.length === 1) warnings.push("One full-model replacement meets the evidence, quality, context and capability filters.");
  if (eligible.length === 2) warnings.push("Two full-model replacements meet the evidence, quality, context and capability filters.");
  if (line.prefix > 0 && !selected.segments.some(segment => segment.cacheSource)) {
    warnings.push("The chosen plan has no billable cache segment. Check the provider mode, minimum prefix, assumed reuse and price trade-off.");
  }
  if (line.batch > 0 && !selected.segments.some(segment => segment.mode === "batch")) {
    warnings.push("The selected plan does not batch traffic. Batch pricing may be unavailable or cost more than the applicable alternative.");
  }
  return {
    line, model: original.model, label, current: current.cost, optimized: selected.cost,
    savings: current.cost.minus(selected.cost), alternatives: eligible.slice(0, 3),
    selected, selectedEvidence: evidenceFor(evidence, selected.target, line.task), warnings, steps,
  };
}

export function optimizeWorkloads(input: Workload[], catalog: Catalog, evidence: EvidenceIndex) {
  const lines = workloadListSchema.parse(input).map(line => optimizeLine(line, catalog, evidence));
  const current = sum(lines.map(line => line.current));
  const optimized = sum(lines.map(line => line.optimized));
  const savings = current.minus(optimized);
  const meterline = optimized.mul(METERLINE_PERCENT).div(100);
  const steps = lines[0].steps.map(({ label }, index) => ({
    label,
    cost: sum(lines.map(line => line.steps[index].cost)),
    savings: sum(lines.map(line => line.steps[index].savings)),
  }));
  return {
    lines, current, optimized, savings, annual: savings.mul(12), annualCurrent: current.mul(12),
    annualOptimized: optimized.mul(12), meterline,
    withMeterline: optimized.minus(meterline), reduction: current.gt(0) ? savings.mul(100).div(current) : null,
    steps, pricingVersion: catalog.version,
  };
}

export type OptimizationReport = ReturnType<typeof optimizeWorkloads>;
export type { Segment };
