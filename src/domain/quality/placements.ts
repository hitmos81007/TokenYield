import { CATALOG_DATE, catalog } from "../pricing/catalog";
import type { Task } from "../workload/workload";
import { indexEvidence, type Evidence, type Tier } from "./evidence";

export const QUALITY_VERSION = "task-evidence-2026-12-20.1";
const open = "https://developers.openai.com/api/docs/guides/model-selection";
const claude = "https://platform.claude.com/docs/en/models/overview";
const gemini = "https://aistudio.google.com/docs/choosing-a-model";
const aa = "https://artificialanalysis.ai";
const mistral = "https://docs.mistral.ai/models";
const deepseek = "https://api-docs.deepseek.com/updates/";
const together = "https://docs.together.ai/docs/serverless/models";

function placements(modelId: string, tasks: Task[], tier: Tier, source: string, observation: string,
  confidence: Evidence["confidence"] = "judgment",
  limitation = "Run an evaluation with your own prompts and acceptance criteria.",
): Evidence[] {
  return tasks.map(task => ({ modelId, task, tier, source, observation, confidence, limitation, checked: CATALOG_DATE }));
}

export const evidenceEntries = [
  ...placements("openai-astra", ["code"], "frontier", `${aa}/articles/gpt-6-3-astra-new-number-two-intelligence`,
    "Artificial Analysis evaluated GPT-6.3 Astra on FrontierCode-AA 2.0 in the Codex harness.", "direct", "Agent harness and reasoning mode affect results."),
  ...placements("openai-astra", ["agentic"], "frontier", `${aa}/evaluations/aa-briefcase`,
    "AA-Briefcase evaluates the exact model’s long-horizon agentic knowledge work.", "direct", "Knowledge-work harness results do not establish every tool chain’s reliability."),
  ...placements("openai-astra", ["chat", "classification", "summarisation", "rag"], "capable", open,
    "OpenAI lists Astra for demanding general work and data analysis. Task suitability is inferred from these documented capabilities."),
  ...placements("openai-sol", ["chat", "classification", "summarisation", "rag", "code", "agentic"], "capable", open,
    "OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates."),
  ...placements("openai-luna", ["chat", "classification", "summarisation"], "economy",
    "https://developers.openai.com/api/docs/guides/deployment-checklist",
    "OpenAI recommends Luna for small, repeatable tasks. Start with short prompts and a narrow success criterion.")
    .map(evidence => ({ ...evidence, routineOnly: true })),
  ...placements("anthropic-fable", ["code"], "frontier", `${aa}/articles/gpt-6-3-astra-new-number-two-intelligence`,
    "Artificial Analysis reports an exact Fable 5.2 coding agent result on FrontierCode-AA 2.0.", "direct", "The result depends on the tested Claude Code harness."),
  ...placements("anthropic-fable", ["agentic"], "frontier", "https://platform.claude.com/docs/en/models/fable-5-2/overview",
    "The exact model card describes long-horizon agents and multistep research.", "direct", "Confirm provider retention and tool constraints before routing production traffic."),
  ...placements("anthropic-opus", ["code"], "frontier", `${aa}/articles/claude-opus-5-5`,
    "Artificial Analysis reports Claude Opus 5.5 results on Terminal-Bench 4.0.", "direct", "Command-line tasks and the tested effort setting are only one coding environment."),
  ...placements("anthropic-opus", ["agentic"], "frontier", `${aa}/evaluations/aa-briefcase`,
    "AA-Briefcase evaluates Claude Opus 5.5 on multi-step agentic knowledge work.", "direct", "The reported setting includes a fallback and does not isolate every use case."),
  ...placements("anthropic-opus", ["chat", "classification", "summarisation", "rag"], "capable", claude,
    "Anthropic recommends Opus 5.5 across general knowledge work. These text use cases are judged as candidates."),
  ...placements("anthropic-sonnet", ["chat", "classification", "summarisation", "rag", "code", "agentic"], "capable", claude,
    "Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment."),
  ...placements("anthropic-haiku", ["classification"], "economy", claude,
    "Anthropic identifies Haiku 5.5 for high-volume classification and extraction.", "direct", "Verify label and field-level accuracy on representative examples."),
  ...placements("anthropic-haiku", ["chat", "summarisation"], "economy", claude,
    "Anthropic supports high-throughput text use with Haiku 5.5. Only simple responses and short summaries are inferred here."),
  ...placements("google-carbon", ["chat", "classification", "summarisation", "rag", "code", "agentic"], "capable", gemini,
    "Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks."),
  ...placements("google-neon", ["chat", "classification", "summarisation", "rag", "code", "agentic"], "capable", gemini,
    "Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types."),
  ...placements("google-hydrogen", ["chat", "classification", "summarisation"], "capable",
    "https://aistudio.google.com/docs/models/gemini-4-hydrogen",
    "The Hydrogen model card documents text generation and structured output. The tier is limited to routine short text tasks.")
    .map(evidence => ({ ...evidence, routineOnly: true })),
  ...placements("google-hydrogen", ["code", "agentic"], "capable", gemini,
    "Google recommends Hydrogen for routine code editing and parallel worker subagents.")
    .map(evidence => ({ ...evidence, routineOnly: true })),
  ...placements("google-flash-lite", ["classification", "summarisation"], "economy", gemini,
    "Google recommends Gemini 3.5 Flash-Lite for large-scale JSON extraction and summarisation.", "direct",
    "Verify accuracy and completeness on representative inputs."),
  ...placements("mistral-large", ["code", "agentic"], "capable", `${mistral}/mistral-large-4-0`,
    "Mistral positions Large 4 for agentic coding and lists structured output and function calling."),
  ...placements("google-flash-lite-31", ["classification"], "economy",
    "https://aistudio.google.com/docs/models/gemini-3.1-flash-lite",
    "Google describes simple data extraction and documents structured output. This supports a narrow trial for routine classification.",
    "judgment", "Measure label precision and recall on representative traffic. General reasoning results do not establish task equivalence.")
    .map(evidence => ({ ...evidence, checked: "2026-12-20", routineOnly: true })),
  ...placements("mistral-large", ["chat", "classification", "summarisation", "rag"], "capable", `${mistral}/mistral-large-4-0`,
    "The same model card lists chat, structured output, and document Q&A. Exact workload performance needs evaluation."),
  ...placements("mistral-small", ["chat", "classification", "summarisation", "rag", "code"], "capable", `${mistral}/mistral-small-4-0-26-03`,
    "Small 4 combines instruction following and coding, with structured output and document Q&A in the official card."),
  ...placements("mistral-ministral", ["chat", "classification", "rag"], "economy", `${mistral}/ministral-3-3b-25-12`,
    "The exact Ministral 3B card lists chat, structured output and document Q&A. Only narrow tasks are assessed."),
  ...placements("deepseek-pro", ["code", "agentic"], "capable", deepseek,
    "DeepSeek documents the V4 Pro family for reasoning and code agents. Exact workload behavior depends on tools and thinking mode."),
  ...placements("deepseek-flash", ["agentic"], "capable", deepseek,
    "DeepSeek’s December release notes identify the exact 1214 API snapshot as an agent capability update."),
  ...placements("deepseek-flash", ["chat", "classification"], "economy",
    "https://api-docs.deepseek.com/quick_start/pricing/",
    "The first-party Flash endpoint supports chat and JSON output. This is capability evidence for narrowly scoped prompts."),
  ...placements("together-glm", ["classification"], "economy", together,
    "Together lists structured output on its exact GLM-5.3 endpoint. This supports a narrow extraction trial."),
  ...placements("together-deepseek", ["classification"], "economy", together,
    "Together lists structured outputs on the 1017 hosted snapshot. First-party 1214 benchmark results are not used for this placement."),
  ...placements("together-minimax", ["classification"], "economy", together,
    "Together lists structured output on the exact MiniMax Flash endpoint. Validate schema adherence and field accuracy."),
];

export const qualityEvidence = indexEvidence(catalog, evidenceEntries);
