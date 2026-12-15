import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { monthlyBaselineCost } from "../../src/domain/engine/baseline";
import type { BaselineWorkload } from "../../src/domain/workload/baseline";

// Invented test rates. They do not represent provider prices.
const syntheticWorkload: BaselineWorkload = {
  requestsPerMonth: 10_000,
  averageInputTokens: 1_000,
  averageOutputTokens: 500,
  inputPricePerMillion: "2",
  outputPricePerMillion: "6",
};

describe("monthlyBaselineCost", () => {
  it("calculates a known total with different input and output rates", () => {
    expect(monthlyBaselineCost(syntheticWorkload).toFixed()).toBe("50");
  });

  it("returns zero for zero requests", () => {
    expect(monthlyBaselineCost({ ...syntheticWorkload, requestsPerMonth: 0 }).isZero()).toBe(true);
  });

  it("preserves sub-cent decimal rates and costs exactly", () => {
    const cost = monthlyBaselineCost({
      requestsPerMonth: 3,
      averageInputTokens: 1,
      averageOutputTokens: 2,
      inputPricePerMillion: "0.1",
      outputPricePerMillion: "0.2",
    });
    expect(cost.toFixed()).toBe("0.0000015");
  });

  it("keeps both large magnitude and fractional digits at the input limits", () => {
    const max = Number.MAX_SAFE_INTEGER;
    const cost = monthlyBaselineCost({
      requestsPerMonth: max,
      averageInputTokens: max,
      averageOutputTokens: max,
      inputPricePerMillion: "999999999999.999999999999",
      outputPricePerMillion: "999999999999.999999999999",
    });
    const scaledTotal = 2n * BigInt(max) ** 2n * 999_999_999_999_999_999_999_999n;
    const scale = 10n ** 18n;
    const exact = `${scaledTotal / scale}.${String(scaledTotal % scale).padStart(18, "0")}`;
    expect(cost.toFixed()).toBe(exact);
  });

  it.each<{ reason: string; change: Partial<BaselineWorkload> }>([
    { reason: "negative requests", change: { requestsPerMonth: -1 } },
    { reason: "fractional tokens", change: { averageInputTokens: 0.5 } },
    { reason: "unsafe integers", change: { requestsPerMonth: Number.MAX_SAFE_INTEGER + 1 } },
    { reason: "infinite tokens", change: { averageOutputTokens: Infinity } },
    { reason: "negative pricing", change: { outputPricePerMillion: "-1.2" } },
    { reason: "an invalid rate", change: { inputPricePerMillion: "NaN" } },
    { reason: "rate precision outside the supported range", change: { inputPricePerMillion: "0.0000000000001" } },
  ])("rejects $reason", ({ change }) => {
    expect(() => monthlyBaselineCost({ ...syntheticWorkload, ...change })).toThrow(ZodError);
  });
});
