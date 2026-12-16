import { catalog } from "../pricing/catalog";
import type { Catalog, Model } from "../pricing/schema";
import { qualityEvidence } from "../quality/placements";
import { acceptWorkloads, METERLINE_PERCENT } from "../engine/optimize";
import { pricingSensitivity } from "../pricing/uncertainty";
import { evidenceType, financialView, playbookFor } from "../engine/report-view";
import { publicSnapshotSchema, QUALITY_VERSION, type PublishInput } from "./contracts";

const publicModel = (model: Model) => ({ id: model.apiId, name: model.name, source: model.pricingSource });

export function sanitizedLines(lines: PublishInput["lines"]) {
  return lines.map((line, index) => ({ ...line, id: `line-${index + 1}`, name: `Workload ${index + 1}` }));
}

export function createSnapshot(input: PublishInput, pricing: Catalog = catalog) {
  const lines = sanitizedLines(input.lines);
  const report = acceptWorkloads(lines, pricing, qualityEvidence).evaluate(input.assumptions.proposals);
  const view = financialView(report, input.assumptions.meterline);
  const playbook = playbookFor(report);
  const sensitivity = pricingSensitivity(lines, input.assumptions.proposals, report, pricing, qualityEvidence);
  const range = (metric: NonNullable<typeof sensitivity>["current"]) => ({ low: metric.low.toFixed(), high: metric.high.toFixed() });
  return publicSnapshotSchema.parse({
    schemaVersion: 1, catalogVersion: report.pricingVersion, qualityVersion: QUALITY_VERSION, pricingChecked: pricing.checked,
    current: report.current.toFixed(), optimized: report.optimized.toFixed(), savings: report.savings.toFixed(),
    annual: report.annual.toFixed(), reduction: report.reduction?.toFixed() ?? null,
    ...(sensitivity && { pricingRange: { current: range(sensitivity.current), optimized: range(sensitivity.optimized), savings: range(sensitivity.savings) } }),
    meterline: input.assumptions.meterline ? { percent: METERLINE_PERCENT, savings: report.meterline.toFixed(), spend: report.withMeterline.toFixed() } : null,
    waterfall: view.waterfall.map(row => ({ ...row, cost: row.cost.toFixed(), before: row.before.toFixed(), savings: row.savings.toFixed() })),
    workloads: report.lines.map((line, index) => {
      const { id, name, ...original } = lines[index];
      void name;
      const evidence = line.selectedEvidence;
      const actions = playbook.flatMap(action => {
        const affected = action.affected.find(item => item.id === id);
        return affected ? [{ label: action.title, savings: affected.savings.toFixed(), source: affected.source }] : [];
      });
      return {
        original, proposal: input.assumptions.proposals[index], model: publicModel(line.model), target: publicModel(line.selected.target),
        strategy: line.selected.strategy, current: line.current.toFixed(), optimized: line.optimized.toFixed(), savings: line.savings.toFixed(),
        evidence: evidence ? { label: evidenceType(evidence), observation: evidence.observation, limitation: evidence.limitation, source: evidence.source } : null,
        actions,
      };
    }),
  });
}
