import type { OptimizationReport } from "../engine/optimize";
import { evidenceType, financialView, playbookFor } from "../engine/report-view";
import { taskLabels } from "../workload/workload";

export function printView(report: OptimizationReport, meterline: boolean) {
  const indexById = new Map(report.lines.map((entry, index) => [entry.line.id, index + 1]));
  return {
    current: report.current,
    optimized: report.optimized,
    savings: report.savings,
    annual: report.annual,
    reduction: report.reduction,
    pricingVersion: report.pricingVersion,
    meterline: meterline ? { spend: report.withMeterline, extraSavings: report.commitment.savings } : null,
    attribution: financialView(report, false).waterfall.filter(row => !row.total),
    workloads: report.lines.map((entry, index) => ({
      number: index + 1, task: taskLabels[entry.line.task], currentModel: entry.model.name, selectedModel: entry.selected.target.name,
      strategy: entry.selected.strategy, requests: entry.line.requests, current: entry.current, optimized: entry.selected.cost, savings: entry.savings,
      assumptions: { input: entry.line.input, output: entry.line.output, routed: entry.line.routed, hit: entry.line.hit,
        prefix: entry.line.prefix, batch: entry.line.batch, quality: entry.line.quality, tokenVolume: entry.line.tokenVolume, currentMode: entry.line.existing },
      pricing: entry.selected.target.pricingSource,
      evidence: entry.selectedEvidence && { label: evidenceType(entry.selectedEvidence), observation: entry.selectedEvidence.observation,
        limitation: entry.selectedEvidence.limitation, source: entry.selectedEvidence.source },
    })),
    actions: playbookFor(report).map(action => ({
      key: action.key, title: action.title, savings: action.savings, prerequisite: action.prerequisite, validation: action.validation,
      workloads: action.affected.flatMap(affected => {
        const number = indexById.get(affected.id);
        return number === undefined ? [] : [number];
      }),
    })),
  };
}
