import { CostDecimal as D } from "./baseline";
import { leverLabels, type OptimizationReport, type Segment } from "./optimize";

export const componentLabels = { inputCost: "Standard input", outputCost: "Output", readCost: "Cache reads", writeCost: "Cache writes" };
type Component = keyof typeof componentLabels;
const components = Object.keys(componentLabels) as Component[];

function composition(segments: Segment[]) {
  return components.map(key => ({
    key, label: componentLabels[key],
    cost: segments.reduce((total, segment) => total.plus(segment.composition[key]), new D(0)),
  }));
}

export function financialView(report: OptimizationReport, commitment: boolean) {
  let before = report.current;
  const entries = report.steps.map(step => {
    const row = { ...step, before, total: false };
    before = step.cost;
    return row;
  });
  const total = (key: string, label: string, cost: InstanceType<typeof D>) => ({ key, label, cost, before: new D(0), savings: new D(0), total: true });
  const waterfall = [
    total("current", "Current monthly spend", report.current),
    ...entries,
    total("optimized", "Optimized public-rate spend", report.optimized),
    ...(commitment ? [{ ...report.commitment, before: report.optimized, total: false }, total("withMeterline", "Illustrative spend", report.withMeterline)] : []),
  ];
  return {
    waterfall,
    currentComposition: composition(report.lines.flatMap(line => line.currentSegments)),
    optimizedComposition: composition(report.lines.flatMap(line => line.selected.segments)),
    trajectory: Array.from({ length: 13 }, (_, month) => ({
      month, current: report.current.mul(month), optimized: report.optimized.mul(month),
    })),
  };
}

export function savingsBand(monthlySavings: InstanceType<typeof D>) {
  if (monthlySavings.lt(50)) return "efficient";
  if (monthlySavings.gt(1000)) return "meterline";
  return "standard";
}

const actionDetails = {
  cache: { title: "Validate prompt caching", effort: "Low", risk: "Low", prerequisite: "Verify minimum prefix and retention for each endpoint.", validation: "Log hit, miss and write tokens. Compare effective spend with a no-change control." },
  batch: { title: "Pilot batch processing", effort: "Medium", risk: "Low", prerequisite: "Confirm eligible work can wait for the provider processing window.", validation: "Measure turnaround, failure rate and effective prices. Keep a synchronous path for urgent traffic." },
  substitution: { title: "Evaluate the selected replacement model", effort: "Medium", risk: "High", prerequisite: "Prepare a representative labeled evaluation set and agree on quality and latency thresholds.", validation: "Shadow run against the current model. Compare quality, actual token volume and cost, then canary before changing traffic." },
  routing: { title: "Pilot mixed-model routing", effort: "High", risk: "High", prerequisite: "Define an auditable rule for routine requests and a fallback to the current model.", validation: "Measure routing errors, fallback frequency, quality and cost on a staged rollout." },
} as const;
const actionOrder = ["substitution", "routing", "cache", "batch"] as const;
const providerHost = (source: string) => new URL(source).hostname;

export function evidenceType(evidence: OptimizationReport["lines"][number]["selectedEvidence"]) {
  if (!evidence) return "No task evidence";
  if (evidence.confidence === "proxy") return "Proxy evidence";
  if (providerHost(evidence.source) === "artificialanalysis.ai") return "Named benchmark · exact model";
  return evidence.confidence === "judgment" ? "Provider documentation · suitability judgment" : "Provider documents this task capability";
}

export function playbookFor(report: OptimizationReport) {
  return actionOrder.flatMap(key => {
    const affected = report.lines.flatMap(line => {
      const stage = line.steps.find(step => step.key === key);
      if (!stage || stage.savings.isZero()) return [];
      const source = key === "cache"
        ? line.selected.segments.find(segment => segment.cacheSource)?.cacheSource ?? line.currentSegments.find(segment => segment.cacheSource)?.cacheSource
        : key === "batch"
          ? [...line.selected.segments, ...line.currentSegments].find(segment => segment.mode === "batch")?.rates
          : null;
      const url = typeof source === "string" ? source
        : source && "source" in source && typeof source.source === "string" ? source.source
          : key === "substitution" || key === "routing" ? line.selectedEvidence?.source : line.selected.target.pricingSource;
      return [{ id: line.line.id, name: line.line.name, savings: stage.savings, source: url ?? line.selected.target.pricingSource }];
    });
    if (!affected.length) return [];
    return [{ key, lever: leverLabels[key], ...actionDetails[key], affected, savings: affected.reduce((n, item) => n.plus(item.savings), new D(0)) }];
  });
}
