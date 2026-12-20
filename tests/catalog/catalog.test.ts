import { describe, expect, it } from "vitest";
import { catalog } from "../../src/domain/pricing/catalog";
import { acceptWorkloads } from "../../src/domain/engine/optimize";
import { catalogSchema, priceBandFor, providerIds, providerNames, type Band } from "../../src/domain/pricing/schema";
import { evidenceFor, indexEvidence } from "../../src/domain/quality/evidence";
import { evidenceEntries, qualityEvidence, QUALITY_VERSION } from "../../src/domain/quality/placements";
import { taskLabels, tasks } from "../../src/domain/workload/workload";

const dollar = (value: string) => "$" + value;
const pair = (input: string, output: string) => `input ${dollar(input)} / output ${dollar(output)} per 1M tokens`;

function cacheLine(cache: Band["cache"], label: string, checked: string) {
  if (!cache) return `- ${label}: unavailable in this modeled band.`;
  const price = cache.type === "explicit"
    ? `write ${dollar(cache.write.short)} (${cache.retention.short}) or ${dollar(cache.write.long)} (${cache.retention.long}) / read ${dollar(cache.read)}`
    : `read ${dollar(cache.read)}, cache miss billed as ordinary input`;
  const minimum = cache.minimumPrefix === null ? "prefix floor unpublished, observed hits required for this model"
    : `minimum cacheable prefix ${cache.minimumPrefix} tokens`;
  return `- ${label}: ${price} per 1M tokens (${minimum}) — ${cache.source} — ${checked}`;
}

function modeLines(band: Band, label: string, checked: string): string[] {
  const result = [cacheLine(band.cache, `${label}Prompt caching`, checked)];
  if (band.batch) {
    result.push(`- ${label}Batch: ${pair(band.batch.input, band.batch.output)} — ${band.batch.source} — ${checked}`);
    result.push(cacheLine(band.batch.cache, `${label}Batch prompt caching`, checked));
  } else {
    result.push(`- ${label}Batch: no applicable verified discount modeled.`);
  }
  return result;
}

function pricingDocument() {
  const sections = providerIds.map(provider => {
    const modelBlocks = catalog.models.filter(model => model.provider === provider).map(model => {
      const checked = `checked ${model.checked ?? catalog.checked}`;
      return [
      `- ${model.name} (${model.apiId}): ${pair(model.standard.input, model.standard.output)} — ${model.pricingSource} — ${checked}`,
      ...modeLines(model, "", checked),
      ...(model.longInput ? [
        `- Long-context (above ${model.longInput.above} input tokens, entire request): ${pair(model.longInput.standard.input, model.longInput.standard.output)} — ${model.longInput.primarySource ?? model.pricingSource} — ${checked}`,
        ...modeLines(model.longInput, "Long-context ", checked),
        ...(model.longInput.alternate ? [
          `- Conflicting alternate long-context output: ${dollar(model.longInput.alternate.output)} Standard and ${dollar(model.longInput.alternate.batchOutput)} Batch per 1M tokens — ${model.longInput.alternate.source} — ${checked}. Input and cache rates agree.`,
        ] : []),
      ] : ["- No separate long-context rate is modeled for this endpoint."]),
      `- Availability and context: ${model.status}; ${model.context} combined tokens; input limit ${model.maxInput ?? "combined window"}, output limit ${model.maxOutput ?? "see host documentation"} — ${model.availabilitySource} — ${checked}`,
      `- Conditions: ${model.modeNotes} ${model.terms}`,
      ].join("\n");
    });
    return `## ${providerNames[provider]}\n\n${modelBlocks.join("\n\n")}`;
  });
  return [
    "# Pricing sources", "",
    `Snapshot \`${catalog.version}\` · Public USD text rates · ${catalog.models.length} active documented endpoints, ${providerIds.length} inference providers`, "",
    "Prices are taken from the provider’s model and pricing documentation. Paid list estimates exclude taxes, contract credits, tool fees and other unmodeled charges. The CLI test compares these lines to the catalog.",
    "Cache and batch rates describe modeled modes only. An absent mode does not imply free usage. OpenAI and Mistral batch cache compatibility is left disabled. DeepSeek V4, Mistral and Together require observed hits where the cache prefix floor is unpublished.", "",
    ...sections.map(section => section + "\n"),
    "## Documented coverage exceptions", "",
    "DeepSeek’s first-party pricing lists two current API identities, Flash and V4 Pro. Older chat/reasoner aliases do not supply a third distinct model. Together hosts an eligible DeepSeek V4.1 Flash 1017 snapshot under a different API ID, with a distinct version and host. This is not counted as a third first-party model.",
    "DeepSeek off-peak is published but excluded from optimization because timing is not collected. For Flash, off-peak input $0.15 / output $0.60 / read $0.003 per 1M. For Pro, off-peak input $0.66 / output $1.98 / read $0.022 per 1M. [DeepSeek peak schedule](https://api-docs.deepseek.com/quick_start/pricing/).",
    "Together’s documented 50% batch discount currently covers listed speech models. The text endpoints here generate no batch savings. [Together batch prices](https://docs.together.ai/docs/inference/batch/overview).",
    "Gemini 4 Argon redirects to Carbon and is excluded. Gemini documents a cache write change effective 2027-01-12. Refresh the snapshot before using it for that pricing period. [Gemini caching terms](https://aistudio.google.com/docs/caching).", "",
    "Astra and Sol estimates use the higher documented rates from the consolidated pricing page. The optimizer reruns alternate published rates and shows the range of estimated savings. Higher baseline spend can increase estimated savings. The historical public snapshot retains the rates at publication.", "",
  ].join("\n");
}

function qualityDocument() {
  return [
    "# Model tiers", "",
    `Evidence snapshot \`${QUALITY_VERSION}\`. Tiers apply to a task and endpoint.`, "",
    "Frontier is reserved for direct, exact-model evidence on advanced tasks. Capable denotes a defensible general-purpose candidate. Economy denotes a suitable candidate for bounded or routine tasks. Must stay frontier admits only direct frontier evidence. Good enough admits capable or frontier. Cheapest that works also admits economical candidates. Unknown or proxy-only evidence does not qualify.",
    "The engine checks active status, input and output capacity and capabilities in addition to the tier. A placement limited to routine traffic can receive only the routed slice unless the owner confirms the entire workload is routine. Using a smaller model still requires an evaluation on the intended production workload.", "",
    "Direct describes exact-model evidence for the task. Judgment describes a conservative inference from exact-model documentation. A published harness result depends on tools, effort, data, and model version. No cross-benchmark arithmetic or customer-level quality guarantee is implied. The table deliberately leaves unevidenced pairs unknown.", "",
    ...tasks.flatMap(task => [
      `## ${taskLabels[task]}`, "",
      "| Model / inference provider | Tier | Evidence | Confidence and limitations |",
      "|---|---|---|---|",
      ...catalog.models.map(model => {
        const entry = evidenceFor(qualityEvidence, model, task);
        const title = `${model.name} / ${providerNames[model.provider]}`;
        return entry
          ? `| ${title} | ${entry.tier}${entry.routineOnly ? " (routine)" : ""} | ${entry.observation} [Source](${entry.source}), checked ${entry.checked} | ${new URL(entry.source).hostname === "artificialanalysis.ai" ? "Benchmark" : "Provider documentation"}, ${entry.confidence}. ${entry.limitation} |`
          : `| ${title} | Unknown | No task placement | Excluded from recommendations for this task. |`;
      }), "",
    ]),
  ].join("\n");
}

describe("versioned provider catalog and evidence", () => {
  it("has distinct active endpoints with a genuine DeepSeek gap", () => {
    expect(catalogSchema.safeParse(catalog).success).toBe(true);
    expect(providerIds.map(provider => catalog.models.filter(model => model.provider === provider).length))
      .toEqual([3, 4, 5, 3, 2, 3, 2]);
    expect(catalog.models.every(model => model.status === "active")).toBe(true);
  });

  it("quotes Gemini 3.1 Flash-Lite and limits placement to routine classification", () => {
    const endpoint = catalog.models.find(model => model.id === "google-flash-lite-31")!;
    expect(endpoint).toMatchObject({ provider: "google", developer: "Google", apiId: "gemini-3.1-flash-lite",
      maxInput: 1_048_576, maxOutput: 65_536, standard: { input: "0.25", output: "1.50" },
      batch: { input: "0.125", output: "0.75", cache: null }, cache: null });
    expect(evidenceFor(qualityEvidence, endpoint, "classification")).toMatchObject({ tier: "economy", routineOnly: true, confidence: "judgment" });
    expect(evidenceFor(qualityEvidence, endpoint, "code")).toBeUndefined();
  });

  it("recommends the exact Gemini pair on a task both can serve and preserves the baseline", () => {
    const report = acceptWorkloads([{
      id: "comparison-fixture", name: "Synthetic long-document classification", provider: "google",
      modelId: "google-flash-lite", task: "classification", quality: "economy", requests: 100,
      input: 1_045_000, output: 10_000, prefix: 0, batch: 0, hit: 0, routed: 0, tokenVolume: 100,
      retention: "short", existing: "list", required: [], observedHit: false, allRoutine: true, sample: true,
    }], catalog, qualityEvidence).evaluate();
    expect(report.lines[0].selected.target.apiId).toBe("gemini-3.1-flash-lite");
    expect(report.current.toFixed(3)).toBe("33.850");
    expect(report.optimized.toFixed(3)).toBe("27.625");
    expect(report.savings.toFixed(3)).toBe("6.225");
  });

  it("rejects duplicate IDs and duplicate host/API pairs", () => {
    const model = catalog.models[0];
    expect(catalogSchema.safeParse({ ...catalog, models: [model, model] }).success).toBe(false);
    expect(catalogSchema.safeParse({ ...catalog, models: [model, { ...model, id: "new-id" }] }).success).toBe(false);
  });

  it.each([
    ["20b", "0.17", "0.36"],
    ["120b", "0.33", "0.71"],
  ])("quotes Groq GPT-OSS %s using its exact host tariff without assigning unverified tiers", (size, input, output) => {
    const model = catalog.models.find(entry => entry.id === `groq-gpt-oss-${size}`)!;
    expect(model).toMatchObject({ provider: "groq", developer: "OpenAI", apiId: `openai/gpt-oss-${size}`,
      standard: { input, output }, context: 131_072, maxOutput: 65_536, cache: null, batch: null });
    expect(tasks.every(task => evidenceFor(qualityEvidence, model, task) == null)).toBe(true);
  });

  it("rejects negative prices, missing sources, impossible context thresholds, and incomplete cache tariffs", () => {
    const first = catalog.models[0];
    const variants = [
      { ...first, standard: { input: "-0.1", output: "2" } },
      { ...first, pricingSource: "" },
      { ...first, maxOutput: first.context + 1 },
      { ...first, longInput: { ...first.longInput, above: first.context } },
      { ...first, cache: { ...first.cache, type: "explicit", write: { short: "1" } } },
    ];
    for (const model of variants) expect(catalogSchema.safeParse({ ...catalog, models: [model] }).success).toBe(false);
  });

  it("changes the entire request band immediately above the official input threshold", () => {
    const haiku = catalog.models.find(model => model.id === "anthropic-haiku")!;
    expect(priceBandFor(haiku, 100_000).standard).toEqual({ input: "0.10", output: "0.50" });
    expect(priceBandFor(haiku, 100_001).standard).toEqual({ input: "0.50", output: "2.50" });
    const astra = catalog.models.find(model => model.id === "openai-astra")!;
    expect(priceBandFor(astra, 272_001).standard).toEqual({ input: "16", output: "80" });
  });

  it("rejects missing evidence references, duplicate placements and nonexistent model IDs", () => {
    const item = evidenceEntries[0];
    expect(() => indexEvidence(catalog, [item, item])).toThrow("Duplicate task evidence");
    expect(() => indexEvidence(catalog, [{ ...item, modelId: "absent" }])).toThrow("Unknown evidence model");
    expect(() => indexEvidence(catalog, [{ ...item, source: "" }])).toThrow();
  });

  it("keeps the employer’s pricing source file synchronized with every production tariff", async () => {
    await expect(pricingDocument()).toMatchFileSnapshot("../../PRICING_SOURCES.md");
  });

  it("keeps the evidence file synchronized with every model and task placement", async () => {
    await expect(qualityDocument()).toMatchFileSnapshot("../../MODEL_TIERS.md");
  });
});
