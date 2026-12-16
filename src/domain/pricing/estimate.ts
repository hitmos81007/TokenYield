import { monthlyBaselineCost } from "../engine/baseline";
import { modelFits } from "../workload/rules";
import type { UsageAmounts } from "./explorer";
import { priceBandFor } from "./metadata";
import type { Model } from "./schema";

export function standardEstimate(model: Model, usage: UsageAmounts) {
  if (model.status !== "active" || !modelFits(model, usage.input, usage.output, [])) return null;
  const rate = priceBandFor(model, usage.input).standard;
  const cost = (outputRate: string) => monthlyBaselineCost({ requestsPerMonth: usage.requests,
    averageInputTokens: usage.input, averageOutputTokens: usage.output,
    inputPricePerMillion: rate.input, outputPricePerMillion: outputRate });
  const upper = cost(rate.output);
  const band = model.longInput;
  const lower = band?.alternate && usage.input > band.above ? cost(band.alternate.output) : upper;
  return { lower, upper };
}
