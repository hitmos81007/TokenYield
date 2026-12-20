import { catalogSchema, type Band, type Catalog, type Model } from "./schema";

export const CATALOG_DATE = "2026-12-15";
const openai = "https://developers.openai.com/api/docs";
const claude = "https://platform.claude.com/docs/en";
const gemini = "https://aistudio.google.com/docs";
const mistral = "https://docs.mistral.ai";
const deepseek = "https://api-docs.deepseek.com";
const together = "https://docs.together.ai/docs/serverless/models";
const groq = "https://console.groq.com/docs";
const anthropicPricing = `${claude}/about-claude/pricing`;
const deepseekPricing = `${deepseek}/quick_start/pricing/`;

const standard = (input: string, output: string) => ({ input, output });
const implicit = (read: string, minimumPrefix: number | null, source: string, trailingStandard?: number) => ({
  type: "implicit" as const, read, minimumPrefix, source, trailingStandard,
});
const explicit = (
  read: string, short: string, long: string, minimumPrefix: number, source: string,
  shortLabel: string, longLabel: string,
) => ({
  type: "explicit" as const, read, minimumPrefix, source,
  write: { short, long }, retention: { short: shortLabel, long: longLabel },
});
const batch = (input: string, output: string, source: string, cache: Band["cache"] = null) => ({ input, output, source, cache });
const full: Model["capabilities"] = ["structured", "tools", "vision"];
const textTools: Model["capabilities"] = ["structured", "tools"];
type ModelInput = Omit<Model, "status" | "maxInput" | "maxOutput" | "longInput" | "cache" | "batch"> &
  Partial<Pick<Model, "maxInput" | "maxOutput" | "longInput" | "cache" | "batch">>;

function model(input: ModelInput): Model {
  return { status: "active", maxInput: null, maxOutput: null, longInput: null, cache: null, batch: null, checked: CATALOG_DATE, ...input };
}

const openCache = (read: string, short: string, long: string) =>
  explicit(read, short, long, 1024, `${openai}/guides/prompt-caching`, "30 minutes", "12 hours");
const openTerms = "OpenAI Standard text rates. Count billable reasoning in output. Fast, Ultrafast, Flex and tool charges are outside this estimate.";
const openNotes = "Batch caches are excluded from the estimate. Confirm prefix retention and write behavior on the chosen endpoint.";
function openModel(id: string, apiId: string, name: string, position: Model["position"], prices: Band, longInput?: Model["longInput"]) {
  const source = `${openai}/models/${apiId}`;
  return model({
    id, apiId, name, position, developer: "OpenAI", provider: "openai", context: 1_050_000,
    maxInput: position === "small" ? null : 922_000, maxOutput: 128_000, capabilities: full,
    pricingSource: source, availabilitySource: source, modeNotes: openNotes, terms: openTerms, ...prices, longInput: longInput ?? null,
    ...(longInput?.alternate ? { checked: "2026-12-16" } : {}),
  });
}

const claudeCache = (read: string, short: string, long: string) =>
  explicit(read, short, long, 512, `${claude}/build-with-claude/prompt-caching`, "5 minutes", "1 hour");
function claudeModel(id: string, apiId: string, name: string, position: Model["position"], prices: Band, longInput?: Model["longInput"]) {
  return model({
    id, apiId, name, position, developer: "Anthropic", provider: "anthropic", context: 1_000_000, maxOutput: 128_000,
    capabilities: full, pricingSource: anthropicPricing, availabilitySource: `${claude}/models/overview`,
    modeNotes: "Global Message Batches can combine with prompt caching. Cache rates reflect the same Batch discount.",
    terms: "Global Claude API rates. Include provider-billed thinking in output. Regional, priority and tool charges are excluded.",
    ...prices, longInput: longInput ?? null,
  });
}

const googleCache = (read: string) => implicit(read, 4096, `${gemini}/caching`, 2050);
function geminiModel(id: string, apiId: string, name: string, position: Model["position"], input: string, output: string,
  read: string, batchInput: string, batchOutput: string, batchRead: string) {
  const source = `${gemini}/pricing#${apiId}`;
  return model({
    id, apiId, name, position, developer: "Google", provider: "google", context: 1_048_576, maxOutput: 65_536,
    capabilities: full, pricingSource: source, availabilitySource: `${gemini}/models/${apiId}`,
    standard: standard(input, output), cache: googleCache(read), batch: batch(batchInput, batchOutput, source, googleCache(batchRead)),
    modeNotes: "Implicit caching in Standard and Batch. Estimate reserves a 2,050-token uncached tail. No storage charge in the checked tier.",
    terms: "Paid text rates include thinking tokens. Excludes long decode and grounding. Google documents a cache billing change for 2027-01-12.",
  });
}

const mistralBatch = `${mistral}/inference/batch-processing`;
function mistralModel(id: string, apiId: string, name: string, position: Model["position"], context: number,
  slug: string, input: string, output: string, batchInput: string, batchOutput: string, read: string) {
  const source = `${mistral}/models/${slug}`;
  return model({
    id, apiId, name, position, developer: "Mistral AI", provider: "mistral", context, capabilities: full,
    pricingSource: source, availabilitySource: source, standard: standard(input, output), batch: batch(batchInput, batchOutput, mistralBatch),
    cache: implicit(read, null, `${mistral}/inference/conversations/advanced/prompt-caching`),
    modeNotes: "Published model-specific cached rate or official 10%-of-input fallback. Prefix eligibility needs observed hits. Batch cache compatibility is unverified.",
    terms: "Text token rates. Enter provider-billed token counts. No priority, residency, or tool fees modeled.",
  });
}

function deepseekModel(id: string, apiId: string, name: string, position: Model["position"],
  input: string, output: string, read: string, modelCapabilities: Model["capabilities"]) {
  return model({
    id, apiId, name, position, developer: "DeepSeek", provider: "deepseek", context: 1_000_000, maxOutput: 384_000,
    capabilities: modelCapabilities, pricingSource: deepseekPricing, availabilitySource: deepseekPricing,
    standard: standard(input, output), cache: implicit(read, null, `${deepseek}/guides/kv_cache/`),
    modeNotes: "Best-effort implicit disk cache. The V4 guide does not publish a stable prefix floor. Current endpoint cache savings require observed hits. No verified batch rate.",
    terms: `First-party snapshot ${position === "flagship" ? "DeepSeek-V4-Pro-0813" : "DeepSeek-V4.1-Flash-1214"}. Conservative peak-only rates. Off-peak needs traffic timing and the provider holiday calendar. Include billed reasoning in output.`,
  });
}

function hostedModel(id: string, apiId: string, name: string, developer: string, position: Model["position"],
  context: number, input: string, output: string, publishedRead: string) {
  return model({
    id, apiId, name, developer, position, provider: "together", context, capabilities: textTools,
    pricingSource: together, availabilitySource: together, standard: standard(input, output),
    cache: implicit(publishedRead, null, "https://docs.together.ai/docs/inference/chat/prompt-caching"),
    modeNotes: "Together does not publish a stable prefix minimum. Cache estimates require evidence of hits on this endpoint. No batch discount for these text models.",
    terms: "Standard serverless text rates for this host. Use host-billed output including any reasoning. Fast, Spot and US-only are outside the snapshot.",
  });
}

const snapshot: Catalog = {
  version: "usd-2026-12-20.1", checked: "2026-12-20", currency: "USD", unit: "per-million-tokens",
  models: [
    openModel("openai-astra", "gpt-6.3-astra", "GPT-6.3 Astra", "flagship", {
      standard: standard("8", "40"), cache: openCache("0.40", "10", "20"), batch: batch("4", "20", `${openai}/models/gpt-6.3-astra`),
    }, {
      above: 272000, standard: standard("16", "80"), cache: openCache("0.80", "20", "40"), batch: batch("8", "40", `${openai}/guides/batch`),
      primarySource: `${openai}/pricing`, alternate: { output: "60", batchOutput: "30", source: `${openai}/models/gpt-6.3-astra` },
    }),
    openModel("openai-sol", "gpt-6.2-sol", "GPT-6.2 Sol", "mid", {
      standard: standard("2", "10"), cache: openCache("0.10", "2.50", "5"), batch: batch("1", "5", `${openai}/models/gpt-6.2-sol`),
    }, {
      above: 272000, standard: standard("4", "20"), cache: openCache("0.20", "5", "10"), batch: batch("2", "10", `${openai}/guides/batch`),
      primarySource: `${openai}/pricing`, alternate: { output: "15", batchOutput: "7.50", source: `${openai}/models/gpt-6.2-sol` },
    }),
    {
      ...openModel("openai-luna", "gpt-6-luna", "GPT-6 Luna", "small", {
        standard: standard("0.10", "0.50"), cache: openCache("0.01", "0.125", "0.25"), batch: batch("0.05", "0.25", `${openai}/guides/batch`),
      }, {
        above: 272000, standard: standard("0.20", "1.00"), cache: openCache("0.02", "0.25", "0.50"),
        batch: batch("0.10", "0.50", `${openai}/guides/batch`),
      }),
      pricingSource: `${openai}/pricing`, checked: "2026-12-16",
    },
    {
      ...claudeModel("anthropic-fable", "claude-fable-5-2", "Claude Fable 5.2", "flagship", {
        standard: standard("8", "40"), cache: claudeCache("0.20", "10", "16"),
        batch: batch("4", "20", anthropicPricing, claudeCache("0.10", "5", "8")),
      }),
      availabilitySource: `${claude}/models/fable-5-2/overview`,
      terms: "Global text rates. Adaptive thinking is always on and billed as output. Anthropic documents a 30-day retention requirement and restricted forced tool choices.",
    },
    claudeModel("anthropic-opus", "claude-opus-5-5", "Claude Opus 5.5", "flagship", {
      standard: standard("4", "20"), cache: claudeCache("0.20", "5", "8"),
      batch: batch("2", "10", anthropicPricing, claudeCache("0.10", "2.50", "4")),
    }),
    claudeModel("anthropic-sonnet", "claude-sonnet-5-5", "Claude Sonnet 5.5", "mid", {
      standard: standard("2", "10"), cache: claudeCache("0.10", "2.50", "4"),
      batch: batch("1", "5", anthropicPricing, claudeCache("0.05", "1.25", "2")),
    }),
    claudeModel("anthropic-haiku", "claude-haiku-5-5", "Claude Haiku 5.5", "small", {
      standard: standard("0.10", "0.50"), cache: claudeCache("0.01", "0.125", "0.20"),
      batch: batch("0.05", "0.25", anthropicPricing, claudeCache("0.005", "0.0625", "0.10")),
    }, {
      above: 100000, standard: standard("0.50", "2.50"), cache: claudeCache("0.05", "0.625", "1"),
      batch: batch("0.25", "1.25", anthropicPricing, claudeCache("0.025", "0.3125", "0.50")),
    }),
    geminiModel("google-carbon", "gemini-4-carbon", "Gemini 4 Carbon", "flagship", "4", "20", "0.20", "2", "10", "0.10"),
    geminiModel("google-neon", "gemini-4-neon", "Gemini 4 Neon", "mid", "3", "15", "0.15", "1.50", "7.50", "0.075"),
    geminiModel("google-hydrogen", "gemini-4-hydrogen", "Gemini 4 Hydrogen", "small", "1.50", "7.50", "0.075", "0.75", "3.75", "0.0375"),
    model({
      id: "google-flash-lite", apiId: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", position: "small",
      developer: "Google", provider: "google", context: 1_114_112, maxInput: 1_048_576, maxOutput: 65_536,
      capabilities: full, pricingSource: `${gemini}/models/gemini-3.5-flash-lite#pricing`,
      availabilitySource: `${gemini}/models/gemini-3.5-flash-lite`, standard: standard("0.30", "2.50"),
      batch: batch("0.15", "1.25", `${gemini}/models/gemini-3.5-flash-lite#pricing`),
      modeNotes: "Published cache reads are $0.03/M Standard and $0.015/M Batch. Explicit storage is $1/M token-hours. Flash-Lite cache estimates are disabled until cache type and storage usage are captured.",
      terms: "Paid API list rates and separately bounded input and output. Includes billed thinking tokens in output.",
    }),
    model({
      id: "google-flash-lite-31", apiId: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash-Lite", position: "small",
      developer: "Google", provider: "google", context: 1_114_112, maxInput: 1_048_576, maxOutput: 65_536,
      capabilities: full, pricingSource: `${gemini}/models/gemini-3.1-flash-lite#pricing`,
      availabilitySource: `${gemini}/models/gemini-3.1-flash-lite`, standard: standard("0.25", "1.50"),
      batch: batch("0.125", "0.75", `${gemini}/models/gemini-3.1-flash-lite#pricing`), checked: "2026-12-20",
      modeNotes: "Published text cache reads are $0.025/M Standard and $0.0125/M Batch. Storage is $1/M token-hours Standard and $0.50/M token-hours Batch. Estimates exclude caching until storage usage is modeled.",
      terms: "Paid text API list rates. Output includes billed thinking tokens. Provider separately bounds input and output.",
    }),
    mistralModel("mistral-large", "mistral-large", "Mistral Large 4", "flagship", 1_000_000, "mistral-large-4-0", "0.70", "2.10", "0.35", "1.05", "0.07"),
    mistralModel("mistral-small", "mistral-small-2603", "Mistral Small 4", "mid", 256_000, "mistral-small-4-0-26-03", "0.15", "0.60", "0.075", "0.30", "0.015"),
    mistralModel("mistral-ministral", "ministral-3b-2512", "Ministral 3 (3B)", "small", 256_000, "ministral-3-3b-25-12", "0.10", "0.10", "0.05", "0.05", "0.01"),
    deepseekModel("deepseek-pro", "deepseek-v4-pro", "DeepSeek V4 Pro", "flagship", "1.32", "3.96", "0.044", textTools),
    deepseekModel("deepseek-flash", "deepseek-flash", "DeepSeek V4.1 Flash", "small", "0.30", "1.20", "0.006", full),
    hostedModel("together-glm", "zai-org/GLM-5.3", "GLM-5.3", "Z.ai", "flagship", 1_048_575, "1.26", "3.96", "0.234"),
    hostedModel("together-deepseek", "deepseek-ai/DeepSeek-V4.1-Flash-1017", "DeepSeek V4.1 Flash 1017", "DeepSeek", "mid", 1_000_000, "0.30", "1.20", "0.006"),
    hostedModel("together-minimax", "MiniMaxAI/MiniMax-M3.1-Flash", "MiniMax M3.1 Flash", "MiniMax", "small", 1_048_576, "0.15", "0.60", "0.015"),
    ...([
      { size: "20b", title: "20B", position: "small", input: "0.17", read: "0.09", output: "0.36" },
      { size: "120b", title: "120B", position: "mid", input: "0.33", read: "0.17", output: "0.71" },
    ] as const).map(row => {
      const source = `${groq}/model/openai/gpt-oss-${row.size}`;
      return model({ id: `groq-gpt-oss-${row.size}`, apiId: `openai/gpt-oss-${row.size}`, name: `GPT-OSS ${row.title}`,
        developer: "OpenAI", provider: "groq", position: row.position, context: 131_072, maxOutput: 65_536,
        capabilities: textTools, standard: standard(row.input, row.output), pricingSource: source,
        availabilitySource: source, checked: "2026-12-20",
        modeNotes: `Published cached input is $${row.read}/M. Automatic cache and batch rates are excluded until exact model eligibility and overlap rules are verified.`,
        terms: "Groq-hosted text estimates exclude external tools. The developer’s benchmarks do not establish quality under Groq’s serving configuration.",
      });
    }),
  ],
};

// The pinned source is validated during server rendering and catalog tests. Drafts still validate in the browser.
export const catalog = typeof window === "undefined" ? catalogSchema.parse(snapshot) : snapshot;
