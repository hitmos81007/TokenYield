import type Decimal from "decimal.js";
import { baselineWorkloadSchema, type BaselineWorkload } from "../workload/baseline";
import { CostDecimal } from "./decimal";

export { CostDecimal } from "./decimal";

const TOKENS_PER_PRICE_UNIT = 1_000_000;
export function monthlyBaselineCost(workload: BaselineWorkload): Decimal {
  const input = baselineWorkloadSchema.parse(workload);
  const inputCost = new CostDecimal(input.inputPricePerMillion).times(input.averageInputTokens);
  const outputCost = new CostDecimal(input.outputPricePerMillion).times(input.averageOutputTokens);

  return inputCost
    .plus(outputCost)
    .times(input.requestsPerMonth)
    .dividedBy(TOKENS_PER_PRICE_UNIT);
}
