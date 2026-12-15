import { z } from "zod";

const quantity = z.int().nonnegative();
const pricePerMillion = z.string().regex(
  /^[0-9]{1,12}(?:\.[0-9]{1,12})?$/,
  "Use a nonnegative decimal string with at most 12 whole and 12 fractional digits.",
);

export const baselineWorkloadSchema = z.strictObject({
  requestsPerMonth: quantity,
  averageInputTokens: quantity,
  averageOutputTokens: quantity,
  inputPricePerMillion: pricePerMillion,
  outputPricePerMillion: pricePerMillion,
});

export type BaselineWorkload = z.infer<typeof baselineWorkloadSchema>;
