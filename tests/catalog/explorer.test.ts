import { describe, expect, it } from "vitest";
import { catalog } from "../../src/domain/pricing/catalog";
import { filterEndpoints, parseUsageAmounts } from "../../src/domain/pricing/explorer";
import { encodeExplorerWorkload, explorerCost, readExplorerWorkload } from "../../src/domain/pricing/explorer-workload";
import { qualityEvidence } from "../../src/domain/quality/placements";
import { validateDraft } from "../../src/domain/workload/draft";

describe("Model pricing explorer", () => {
  const model = catalog.models.find(model => model.id === "openai-astra")!;
  it("matches provider and API names and applies the same task quality rule as the optimizer", () => {
    const search = { search: "openai luna", provider: "openai" as const, task: "" as const, quality: "" as const };
    expect(filterEndpoints(catalog, qualityEvidence, search).map(model => model.id)).toEqual(["openai-luna"]);
    expect(filterEndpoints(catalog, qualityEvidence, { ...search, task: "code", quality: "frontier" })).toEqual([]);
    expect(filterEndpoints(catalog, qualityEvidence, { search: "", provider: "deepseek", task: "", quality: "" })).toHaveLength(2);
  });

  it("uses the engine's long-context tariff and rejects an impossible input", () => {
    expect(explorerCost(catalog, model, { requests: 1_000_000, input: 272000, output: 1 })?.toFixed()).toBe("2176040");
    expect(explorerCost(catalog, model, { requests: 1_000_000, input: 272001, output: 1 })?.toFixed()).toBe("4352076");
    expect(explorerCost(catalog, model, { requests: 1, input: 1_000_000, output: 1 })).toBeNull();
    const luna = catalog.models.find(candidate => candidate.id === "openai-luna")!;
    expect(explorerCost(catalog, luna, { requests: 1_000_000, input: 272001, output: 1 })?.toFixed()).toBe("54401.2");
    expect(parseUsageAmounts({ requests: "1.5", input: "1", output: "0" })).toBeNull();
  });

  it("round-trips a private selected model and volume through the existing draft validator", () => {
    const volumes = { requests: 10000, input: 700, output: 160 };
    const stored = encodeExplorerWorkload(model, volumes, "chat", "capable", "example");
    const draft = readExplorerWorkload(() => ({ getItem: () => stored }) as unknown as Storage);
    expect(draft?.modelId).toBe(model.id);
    expect(validateDraft(draft!).cost?.eq(explorerCost(catalog, model, volumes)!)).toBe(true);
    expect(readExplorerWorkload(() => ({ getItem: () => '{"invalid":true}' }) as unknown as Storage)).toBeNull();
  });
});
