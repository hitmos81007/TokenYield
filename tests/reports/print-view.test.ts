import { describe, expect, it } from "vitest";
import { acceptWorkloads } from "../../src/domain/engine/optimize";
import { catalog } from "../../src/domain/pricing/catalog";
import { qualityEvidence } from "../../src/domain/quality/placements";
import { printView } from "../../src/domain/reports/print-view";
import { exampleLines, validateDraft } from "../../src/domain/workload/draft";

describe("Private print projection", () => {
  it("matches the selected scenario, marginal savings and optional fictional capacity assumption", () => {
    const lines = exampleLines().map((line, index) => validateDraft({ ...line, name: `Confidential label ${index}` }).workload!);
    const analysis = acceptWorkloads(lines, catalog, qualityEvidence);
    const proposals = analysis.original.map(proposal => ({ ...proposal, tokenVolume: 120 }));
    const result = analysis.evaluate(proposals);
    const print = printView(result, true);
    expect(print.current.eq(result.current)).toBe(true);
    expect(print.optimized.eq(result.optimized)).toBe(true);
    expect(print.savings.eq(result.savings)).toBe(true);
    expect(print.annual.eq(result.annual)).toBe(true);
    expect(print.attribution.map(row => row.savings)).toEqual(result.steps.map(row => row.savings));
    expect(print.meterline?.spend.eq(result.withMeterline)).toBe(true);
    expect(print.workloads[0].assumptions.tokenVolume).toBe(120);
    expect(print.actions.length).toBeGreaterThan(0);
    expect(JSON.stringify(print)).not.toContain("Confidential label");
    expect(printView(result, false).meterline).toBeNull();
  });
});
