import { describe, expect, it } from "vitest";
import { CostDecimal } from "../../src/domain/engine/baseline";
import { acceptWorkloads, currentEstimate, optimizeLine, optimizeWorkloads } from "../../src/domain/engine/optimize";
import { financialView, playbookFor, savingsBand } from "../../src/domain/engine/report-view";
import { presetProposals, qualityChanged } from "../../src/domain/engine/scenarios";
import { catalog } from "../../src/domain/pricing/catalog";
import type { Catalog, Model } from "../../src/domain/pricing/schema";
import { indexEvidence, type Evidence } from "../../src/domain/quality/evidence";
import type { Workload } from "../../src/domain/workload/workload";

const source = "https://example.org/synthetic-fixture";
const writeCache = (read: string, short: string, long: string) => ({
  type: "explicit" as const, minimumPrefix: 500, read, source,
  write: { short, long }, retention: { short: "5 minutes", long: "1 hour" },
});

describe("M2 scenario baselines and financial projections", () => {
  it("holds accepted paid-cache cost fixed through changed hit, batch, routing and quality assumptions", () => {
    const fixture = makeCatalog(current, smaller);
    const index = indexEvidence(fixture, [assess(current), assess(smaller)]);
    const original = { ...base, existing: "cache" as const, prefix: 100, hit: 100 };
    const acceptance = acceptWorkloads([original], fixture, index);
    const initial = acceptance.evaluate();
    original.hit = 25;
    const proposed = { ...acceptance.original[0], hit: 20, prefix: 25, batch: 100, routed: 50, quality: "frontier" as const };
    const outcome = acceptance.evaluate([proposed]);
    expect(initial.current.toFixed()).toBe("8.8");
    expect(outcome.current.toFixed()).toBe("8.8");
    expect(outcome.lines[0].line.hit).toBe(20);
    expect(acceptWorkloads([original], fixture, index).evaluate().current.toFixed()).toBe("15.7");
    expect(qualityChanged(acceptance.original[0], proposed)).toBe(1);
  });

  it("supports independent current billing and proposed cache assumptions in one accepted draft", () => {
    const fixture = makeCatalog(current);
    const original = { ...base, existing: "cache" as const, prefix: 50, hit: 0,
      currentBilling: { prefix: 50, hit: 75, batch: 0, observedHit: false, retention: "short" as const } };
    const report = optimizeWorkloads([original], fixture, indexEvidence(fixture, []));
    expect(report.current.toFixed()).toBe("13.55");
    expect(report.optimized.toFixed()).toBe("13.55");
  });

  it("chooses cache independently for the original placement and batch for the routed model", () => {
    const implicit = { ...current, batch: null, cache: { type: "implicit" as const, minimumPrefix: 500, read: "0", source } };
    const target = { ...smaller, cache: writeCache("0", "3", "4"), batch: { input: "0.50", output: "1", source, cache: null } };
    const result = run({ routed: 50, hit: 20, batch: 50 }, [implicit, target], [assess(current), assess(smaller, { routineOnly: true })]);
    expect(result.selected.strategy).toBe("route");
    expect(result.optimized.toFixed()).toBe("9.1"); // $7.60 cached original traffic + $1.50 routed sync/batch traffic.
    expect(result.selected.segments.filter(segment => segment.model.id === target.id).every(segment => !segment.cacheSource)).toBe(true);
    expect(result.steps.map(step => step.savings.toFixed())).toEqual(["0", "6", "0.4", "0.5"]);
    expectConservation(result);
  });

  it("keeps negative substitution attribution and standalone hypothetical commitment", () => {
    const target = { ...smaller, standard: { input: "5", output: "4" }, cache: { type: "implicit" as const, minimumPrefix: 500, read: "0.05", source } };
    const fixture = makeCatalog(current, target);
    const report = optimizeWorkloads([{ ...base, existing: "cache", prefix: 100, hit: 100 }], fixture, indexEvidence(fixture, [assess(current), assess(smaller)]));
    expect(report.optimized.toFixed()).toBe("4.1");
    expect(report.steps.map(step => [step.key, step.savings.toFixed()]))
      .toEqual([["substitution", "-5.2"], ["routing", "0"], ["cache", "9.9"], ["batch", "0"]]);
    const view = financialView(report, true);
    expect(view.waterfall.at(-1)?.cost.toFixed()).toBe("3.28");
    expect(view.waterfall.find(row => row.key === "commitment")?.savings.toFixed()).toBe("0.82");
    expect(financialView(report, false).waterfall.some(row => row.key === "commitment")).toBe(false);
    expect(view.currentComposition.map(part => part.cost.toFixed())).toEqual(["0", "8", "0.8", "0"]);
    expect(view.optimizedComposition.map(part => part.cost.toFixed())).toEqual(["0", "4", "0.1", "0"]);
    expect(view.trajectory[12].current.toFixed()).toBe("105.6");
    expect(view.trajectory[12].optimized.toFixed()).toBe("49.2");
    expect(playbookFor(report).map(action => action.key)).toEqual(["substitution", "cache"]);
  });

  it("transforms reviewed shares deterministically without changing quality or activating a zero", () => {
    const fixture = makeCatalog(current);
    const acceptance = acceptWorkloads([{ ...base, hit: 75, routed: 0, batch: 50 }], fixture, indexEvidence(fixture, []));
    expect(presetProposals(acceptance.original, "conservative")[0]).toMatchObject({ hit: 56, routed: 0, batch: 37, quality: "capable" });
    const optimistic = presetProposals(acceptance.original, "optimistic");
    expect(optimistic[0]).toMatchObject({ hit: 94, routed: 0, batch: 63, quality: "capable" });
    expect(acceptance.evaluate(optimistic).current.toFixed()).toBe(acceptance.evaluate().current.toFixed());
  });

  it.each([["0", "efficient"], ["49.999", "efficient"], ["50", "standard"], ["1000", "standard"], ["1000.001", "meterline"]] as const)(
    "uses a strict threshold for public-rate savings %s", (savings, category) => {
      expect(savingsBand(new CostDecimal(savings))).toBe(category);
    },
  );
});
const current: Model = {
  ...catalog.models[0], id: "current", apiId: "synthetic-current", context: 20_000,
  maxInput: null, maxOutput: 5_000, longInput: null, pricingSource: source,
  standard: { input: "4", output: "8" }, cache: writeCache("0.4", "5", "8"),
  batch: { input: "2", output: "4", source, cache: null },
};
const smaller: Model = {
  ...current, id: "smaller", apiId: "synthetic-smaller", position: "small",
  standard: { input: "1", output: "2" }, cache: null, batch: null,
};
const base: Workload = {
  id: "example", name: "Synthetic example", provider: "openai", modelId: "current",
  requests: 1000, input: 2000, output: 1000, task: "classification", quality: "capable",
  prefix: 50, batch: 0, hit: 0, routed: 0, retention: "short", tokenVolume: 100,
  existing: "list", required: [], observedHit: false, allRoutine: false, sample: false,
};
const makeCatalog = (...models: Model[]): Catalog => ({ ...catalog, models });
const assess = (model: Model, change: Partial<Evidence> = {}): Evidence => ({
  modelId: model.id, task: "classification", tier: "capable", confidence: "direct",
  source, checked: catalog.checked, observation: "Synthetic evidence", limitation: "Unit test only", ...change,
});

function run(changes: Partial<Workload> = {}, models = [current], entries: Evidence[] = [assess(current)]) {
  const fixture = makeCatalog(...models);
  return optimizeLine({ ...base, ...changes }, fixture, indexEvidence(fixture, entries));
}

function expectConservation(result: ReturnType<typeof run>) {
  const count = result.selected.segments.reduce((total, segment) => total.plus(segment.requests), new CostDecimal(0));
  const savings = result.steps.reduce((total, step) => total.plus(step.savings), new CostDecimal(0));
  expect(count.toFixed()).toBe(String(result.line.requests));
  expect(savings.toFixed()).toBe(result.current.minus(result.optimized).toFixed());
  expect(result.optimized.gte(0)).toBe(true);
}

describe("segmented cost and explicit cache writes", () => {
  it("prices 1000 × (2000 × $4 + 1000 × $8) / 1M at $16", () => expect(run().current.toFixed()).toBe("16"));

  it("conserves traffic and suppresses percentage savings for zero baseline", () => {
    const fixture = makeCatalog(current);
    const result = optimizeWorkloads([{ ...base, requests: 0 }], fixture, indexEvidence(fixture, []));
    expect(result.reduction).toBeNull();
    expectConservation(result.lines[0]);
  });

  it("bills 750 reads, 250 writes and 1000 uncached tokens for $13.55", () => {
    const result = run({ hit: 75 });
    const [segment] = result.selected.segments;
    expect(result.optimized.toFixed()).toBe("13.55");
    expect(segment.tokens.read.toFixed()).toBe("750");
    expect(segment.tokens.write.toFixed()).toBe("250");
    expect(segment.tokens.uncached.toFixed()).toBe("1000");
    expectConservation(result);
  });

  it("charges a larger write rate for the longer retention window", () => {
    expect(run({ hit: 75, retention: "long" }).optimized.toFixed()).toBe("14.3");
  });

  it("does not recommend a cache full of charged misses", () => {
    expect(run().optimized.toFixed()).toBe("16");
    expect(run({ existing: "cache" }).current.toFixed()).toBe("17");
    expect(run({ hit: 5, retention: "long" }).optimized.toFixed()).toBe("16");
  });

  it.each([{ hit: 100, prefix: 0 }, { hit: 100, prefix: 24 }])("does not cache with $prefix% repeated input", changes => {
    expect(run(changes).optimized.toFixed()).toBe("16");
  });

  it("uses the documented hit rate across the full verified prefix", () => {
    expect(run({ hit: 100 }).optimized.toFixed()).toBe("12.4");
  });

  it("keeps the uncached tail and has no write fees for implicit caching", () => {
    const implicit = { ...current, cache: { type: "implicit" as const, minimumPrefix: 1000, read: "0.1", source, trailingStandard: 1000 } };
    const result = run({ hit: 100, prefix: 100 }, [implicit]);
    expect(result.optimized.toFixed()).toBe("12.1");
    expect(result.selected.segments[0].tokens.write.toFixed()).toBe("0");
  });

  it("requires observed cache hits for unpublished minimums, only on the current model", () => {
    const implicit = { ...current, cache: { type: "implicit" as const, minimumPrefix: null, read: "0.4", source } };
    expect(run({ hit: 75 }, [implicit]).optimized.toFixed()).toBe("16");
    expect(run({ hit: 75, observedHit: true }, [implicit]).optimized.toFixed()).toBe("13.3");
    const target = { ...smaller, cache: implicit.cache };
    expect(run({ hit: 75, observedHit: true }, [implicit, target], [assess(current), assess(smaller)]).optimized.toFixed()).toBe("4");
  });

  it.each([[0, "16"], [50, "12"], [100, "8"]] as const)("batches only the eligible %s%%", (batch, expected) => {
    const result = run({ batch });
    expect(result.optimized.toFixed()).toBe(expected);
    expectConservation(result);
  });

  it("prices disjoint batch and cache when no combined mode is documented", () => {
    const result = run({ batch: 50, hit: 75 });
    expect(result.optimized.toFixed()).toBe("10.775");
    expect(result.selected.segments.find(segment => segment.mode === "batch")?.tokens.read.toFixed()).toBe("0");
    expectConservation(result);
  });

  it("uses the discounted cache write/read rates only when combination is documented", () => {
    const combined = { ...current, batch: { ...current.batch!, cache: writeCache("0.2", "2.50", "4") } };
    const result = run({ batch: 50, hit: 75 }, [combined]);
    expect(result.optimized.toFixed()).toBe("10.1625");
    expect(result.selected.segments.find(segment => segment.mode === "batch")?.cacheReadRate).toBe("0.2");
    expectConservation(result);
    const existing = run({ existing: "cache-batch", batch: 50, hit: 75 }, [combined]);
    expect(existing.current.toFixed()).toBe("10.1625");
    expect(existing.savings.toFixed()).toBe("0");
    expect(() => run({ existing: "cache-batch", batch: 50, hit: 75 })).toThrow("same segment");
  });

  it("neither adds unsupported batch savings nor double-counts existing batch use", () => {
    expect(run({ batch: 100 }, [{ ...current, batch: null }]).savings.toFixed()).toBe("0");
    expect(run({ batch: 100, existing: "batch" }).current.toFixed()).toBe("8");
    expect(run({ batch: 100, existing: "batch" }).savings.toFixed()).toBe("0");
  });
});

describe("eligibility, strategy and portfolio reconciliation", () => {
  const smallerEvidence = assess(smaller, { routineOnly: true });
  const entries = [assess(current), smallerEvidence];

  it.each([[0, "16", "retain"], [35, "11.8", "route"], [100, "4", "route"]] as const)(
    "compares a %s%% easy-request split without counting a full replacement", (routed, total, strategy) => {
      const result = run({ routed }, [current, smaller], entries);
      expect(result.selected.strategy).toBe(strategy);
      expect(result.optimized.toFixed()).toBe(total);
      expectConservation(result);
    },
  );

  it("selects a full replacement when the routine workload is explicitly affirmed", () => {
    const result = run({ routed: 35, allRoutine: true }, [current, smaller], entries);
    expect(result.selected.strategy).toBe("replace");
    expect(result.optimized.toFixed()).toBe("4");
    expect(result.selected.segments).toHaveLength(1);
    expectConservation(result);
  });

  it("never routes to a below-frontier or proxy-evidence target", () => {
    expect(run({ quality: "frontier", routed: 35 }, [current, smaller], [assess(current, { tier: "frontier" }), assess(smaller)]).label).toBe("Retain model");
    expect(run({ routed: 35 }, [current, smaller], [assess(current), assess(smaller, { confidence: "proxy" })]).alternatives).toHaveLength(0);
    expect(run({ routed: 35 }, [current, smaller], [assess(current)]).alternatives).toHaveLength(0);
  });

  it("filters missing capabilities and context, including adjusted token counts", () => {
    const stripped = { ...smaller, capabilities: [] };
    const narrow = { ...smaller, context: 3500 };
    expect(run({ required: ["tools"] }, [current, stripped], [assess(current), assess(smaller)]).alternatives).toHaveLength(0);
    expect(run({ tokenVolume: 120 }, [current, narrow], [assess(current), assess(smaller)]).alternatives).toHaveLength(0);
    expect(() => run({ input: 19999 })).toThrow("cannot fit");
  });

  it("orders equal-cost recommendations stably and uses replacement cache rates", () => {
    const cached = { ...smaller, cache: { type: "implicit" as const, minimumPrefix: 500, read: "0.1", source } };
    const tied = { ...cached, id: "a-smaller" };
    const result = run({ hit: 75, allRoutine: true }, [current, cached, tied], [...entries, assess(tied)]);
    expect(result.alternatives.map(option => option.model.id)).toEqual(["a-smaller", "smaller"]);
    expect(result.optimized.toFixed()).toBe("3.325");
  });

  it("rejects invalid numbers, model mismatches and incompatible current modes", () => {
    expect(() => run({ requests: -1 })).toThrow();
    expect(() => run({ input: 1.5 })).toThrow();
    expect(() => run({ prefix: 101 })).toThrow();
    expect(() => run({ provider: "deepseek" })).toThrow("active model");
    expect(() => run({ existing: "cache", prefix: 0 })).toThrow("eligible prefix");
    expect(() => run({ existing: "batch" })).toThrow("positive eligible share");
  });

  it("adds independent workloads and applies the 20% Meterline assumption exactly once", () => {
    const fixture = makeCatalog(current, smaller);
    const result = optimizeWorkloads([
      { ...base, allRoutine: true },
      { ...base, id: "second", allRoutine: true, requests: 2000 },
    ], fixture, indexEvidence(fixture, entries));
    expect(result.current.toFixed()).toBe("48");
    expect(result.optimized.toFixed()).toBe("12");
    expect(result.annual.toFixed()).toBe("432");
    expect(result.meterline.toFixed()).toBe("2.4");
    expect(result.withMeterline.toFixed()).toBe("9.6");
    expect(result.steps.reduce((total, step) => total.plus(step.savings), new CostDecimal(0)).toFixed()).toBe("36");
  });

  it("preserves monotonic baseline spend at high supported usage", () => {
    const fixture = makeCatalog(current);
    const before = currentEstimate({ ...base, requests: 999_999_999 }, fixture).cost;
    const after = currentEstimate({ ...base, requests: 1_000_000_000 }, fixture).cost;
    expect(after.toFixed()).toBe("16000000");
    expect(after.minus(before).toFixed()).toBe("0.016");
  });
});
