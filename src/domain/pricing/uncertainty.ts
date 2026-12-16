import { acceptWorkloads, type OptimizationReport, type Proposal } from "../engine/optimize";
import { CostDecimal } from "../engine/decimal";
import type { EvidenceIndex } from "../quality/evidence";
import type { Workload } from "../workload/workload";
import type { Catalog } from "./schema";

// Re-evaluate each documented interpretation consistently across all workloads.
// A higher current rate can raise savings even though spend is conservatively priced.
export function pricingSensitivity(workloads: Workload[], proposals: Proposal[], primary: OptimizationReport,
  catalog: Catalog, evidence: EvidenceIndex) {
  const disputed = catalog.models.filter(model => model.longInput?.alternate && workloads.some((line, index) =>
    line.output !== 0 && Math.max(line.input, Math.ceil(line.input * proposals[index].tokenVolume / 100)) > model.longInput!.above));
  if (!disputed.length) return null;
  const outcomes = [primary];
  for (let mask = 1; mask < 2 ** disputed.length; mask++) {
    const models = catalog.models.map(model => {
      const index = disputed.indexOf(model);
      const band = model.longInput;
      if (index < 0 || !(mask & (1 << index)) || !band?.alternate) return model;
      return { ...model, longInput: { ...band, standard: { ...band.standard, output: band.alternate.output },
        batch: band.batch && { ...band.batch, output: band.alternate.batchOutput } } };
    });
    outcomes.push(acceptWorkloads(workloads, { ...catalog, models }, evidence).evaluate(proposals));
  }
  const range = (key: "current" | "optimized" | "savings") => {
    const values = outcomes.map(outcome => outcome[key]);
    return { low: CostDecimal.min(...values), high: CostDecimal.max(...values) };
  };
  const current = range("current");
  const optimized = range("optimized");
  const savings = range("savings");
  return current.low.eq(current.high) && optimized.low.eq(optimized.high) && savings.low.eq(savings.high)
    ? null : { current, optimized, savings };
}
