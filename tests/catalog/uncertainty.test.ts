import { expect, it } from "vitest";
import { acceptWorkloads } from "../../src/domain/engine/optimize";
import { catalog } from "../../src/domain/pricing/catalog";
import { standardEstimate } from "../../src/domain/pricing/estimate";
import { pricingSensitivity } from "../../src/domain/pricing/uncertainty";
import { qualityEvidence } from "../../src/domain/quality/placements";
import { createSnapshot } from "../../src/domain/reports/snapshot";
import { publishInput, workload } from "../reports/fixture";

const astra = catalog.models.find(model => model.apiId === "gpt-6.3-astra")!;
const sol = catalog.models.find(model => model.apiId === "gpt-6.2-sol")!;

it("uses the disputed whole-request rates only above the documented threshold", () => {
  expect(standardEstimate(astra, { requests: 1000, input: 272_000, output: 1000 })?.upper.toFixed()).toBe("2216");
  const above = standardEstimate(astra, { requests: 1000, input: 272_001, output: 1000 })!;
  expect(above.lower.toFixed()).toBe("4412.016");
  expect(above.upper.toFixed()).toBe("4432.016");
  expect(standardEstimate(sol, { requests: 1000, input: 272_001, output: 1000 })?.lower.toFixed()).toBe("1103.004");
  expect(standardEstimate(astra, { requests: 1000, input: 923_000, output: 1000 })).toBeNull();
});

it("uses both documented batch output rates and preserves the primary ledger", () => {
  const lines = [{ ...workload, provider: "openai" as const, modelId: astra.id, required: [], existing: "batch" as const,
    requests: 1000, input: 272_001, output: 1000, batch: 100 }];
  const accepted = acceptWorkloads(lines, catalog, qualityEvidence);
  const report = accepted.evaluate();
  const spread = pricingSensitivity(lines, accepted.original, report, catalog, qualityEvidence)!;
  expect(report.current.toFixed()).toBe("2216.008");
  expect(spread.current.low.toFixed()).toBe("2206.008");
  expect(spread.savings.high.gte(report.savings)).toBe(true);
  const reconciled = report.steps.reduce((total, step) => total.plus(step.savings), report.savings.times(0));
  expect(reconciled.eq(report.savings)).toBe(true);
  const published = createSnapshot({ ...publishInput(), lines, assumptions: { proposals: accepted.original, meterline: false } });
  expect(published.pricingRange?.current.high).toBe(report.current.toFixed());
});

it("omits uncertainty on an ordinary short request", () => {
  const lines = publishInput().lines;
  const accepted = acceptWorkloads(lines, catalog, qualityEvidence);
  expect(pricingSensitivity(lines, accepted.original, accepted.evaluate(), catalog, qualityEvidence)).toBeNull();
});
