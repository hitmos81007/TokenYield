import { describe, expect, it } from "vitest";
import { CostDecimal } from "../../src/domain/engine/baseline";
import { currentEstimate, optimizeLine, optimizeWorkloads } from "../../src/domain/engine/optimize";
import { catalog } from "../../src/domain/pricing/catalog";
import type { Catalog, Model } from "../../src/domain/pricing/schema";
import { indexEvidence, type Evidence } from "../../src/domain/quality/evidence";
import type { Workload } from "../../src/domain/workload/workload";

const source = "https://example.org/synthetic-fixture";
const writeCache = (read: string, short: string, long: string) => ({
  type: "explicit" as const, minimumPrefix: 500, read, source,
  write: { short, long }, retention: { short: "5 minutes", long: "1 hour" },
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
