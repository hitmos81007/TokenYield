# Model tiers

Evidence snapshot `task-evidence-2026-12-20.1`. Tiers apply to a task and endpoint.

Frontier is reserved for direct, exact-model evidence on advanced tasks. Capable denotes a defensible general-purpose candidate. Economy denotes a suitable candidate for bounded or routine tasks. Must stay frontier admits only direct frontier evidence. Good enough admits capable or frontier. Cheapest that works also admits economical candidates. Unknown or proxy-only evidence does not qualify.
The engine checks active status, input and output capacity and capabilities in addition to the tier. A placement limited to routine traffic can receive only the routed slice unless the owner confirms the entire workload is routine. Using a smaller model still requires an evaluation on the intended production workload.

Direct describes exact-model evidence for the task. Judgment describes a conservative inference from exact-model documentation. A published harness result depends on tools, effort, data, and model version. No cross-benchmark arithmetic or customer-level quality guarantee is implied. The table deliberately leaves unevidenced pairs unknown.

## Chat

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | capable | OpenAI lists Astra for demanding general work and data analysis. Task suitability is inferred from these documented capabilities. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | economy (routine) | OpenAI recommends Luna for small, repeatable tasks. Start with short prompts and a narrow success criterion. [Source](https://developers.openai.com/api/docs/guides/deployment-checklist), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Fable 5.2 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Opus 5.5 / Anthropic | capable | Anthropic recommends Opus 5.5 across general knowledge work. These text use cases are judged as candidates. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | economy | Anthropic supports high-throughput text use with Haiku 5.5. Only simple responses and short summaries are inferred here. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | capable (routine) | The Hydrogen model card documents text generation and structured output. The tier is limited to routine short text tasks. [Source](https://aistudio.google.com/docs/models/gemini-4-hydrogen), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 3.5 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 3.1 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Mistral Large 4 / Mistral AI | capable | The same model card lists chat, structured output, and document Q&A. Exact workload performance needs evaluation. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | capable | Small 4 combines instruction following and coding, with structured output and document Q&A in the official card. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Ministral 3 (3B) / Mistral AI | economy | The exact Ministral 3B card lists chat, structured output and document Q&A. Only narrow tasks are assessed. [Source](https://docs.mistral.ai/models/ministral-3-3b-25-12), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4 Pro / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash / DeepSeek | economy | The first-party Flash endpoint supports chat and JSON output. This is capability evidence for narrowly scoped prompts. [Source](https://api-docs.deepseek.com/quick_start/pricing/), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GLM-5.3 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash 1017 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| MiniMax M3.1 Flash / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |

## Classification / extraction

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | capable | OpenAI lists Astra for demanding general work and data analysis. Task suitability is inferred from these documented capabilities. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | economy (routine) | OpenAI recommends Luna for small, repeatable tasks. Start with short prompts and a narrow success criterion. [Source](https://developers.openai.com/api/docs/guides/deployment-checklist), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Fable 5.2 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Opus 5.5 / Anthropic | capable | Anthropic recommends Opus 5.5 across general knowledge work. These text use cases are judged as candidates. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | economy | Anthropic identifies Haiku 5.5 for high-volume classification and extraction. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, direct. Verify label and field-level accuracy on representative examples. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | capable (routine) | The Hydrogen model card documents text generation and structured output. The tier is limited to routine short text tasks. [Source](https://aistudio.google.com/docs/models/gemini-4-hydrogen), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 3.5 Flash-Lite / Google Gemini | economy | Google recommends Gemini 3.5 Flash-Lite for large-scale JSON extraction and summarisation. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, direct. Verify accuracy and completeness on representative inputs. |
| Gemini 3.1 Flash-Lite / Google Gemini | economy (routine) | Google describes simple data extraction and documents structured output. This supports a narrow trial for routine classification. [Source](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite), checked 2026-12-20 | Provider documentation, judgment. Measure label precision and recall on representative traffic. General reasoning results do not establish task equivalence. |
| Mistral Large 4 / Mistral AI | capable | The same model card lists chat, structured output, and document Q&A. Exact workload performance needs evaluation. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | capable | Small 4 combines instruction following and coding, with structured output and document Q&A in the official card. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Ministral 3 (3B) / Mistral AI | economy | The exact Ministral 3B card lists chat, structured output and document Q&A. Only narrow tasks are assessed. [Source](https://docs.mistral.ai/models/ministral-3-3b-25-12), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4 Pro / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash / DeepSeek | economy | The first-party Flash endpoint supports chat and JSON output. This is capability evidence for narrowly scoped prompts. [Source](https://api-docs.deepseek.com/quick_start/pricing/), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GLM-5.3 / Together AI | economy | Together lists structured output on its exact GLM-5.3 endpoint. This supports a narrow extraction trial. [Source](https://docs.together.ai/docs/serverless/models), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4.1 Flash 1017 / Together AI | economy | Together lists structured outputs on the 1017 hosted snapshot. First-party 1214 benchmark results are not used for this placement. [Source](https://docs.together.ai/docs/serverless/models), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| MiniMax M3.1 Flash / Together AI | economy | Together lists structured output on the exact MiniMax Flash endpoint. Validate schema adherence and field accuracy. [Source](https://docs.together.ai/docs/serverless/models), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |

## Summarisation

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | capable | OpenAI lists Astra for demanding general work and data analysis. Task suitability is inferred from these documented capabilities. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | economy (routine) | OpenAI recommends Luna for small, repeatable tasks. Start with short prompts and a narrow success criterion. [Source](https://developers.openai.com/api/docs/guides/deployment-checklist), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Fable 5.2 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Opus 5.5 / Anthropic | capable | Anthropic recommends Opus 5.5 across general knowledge work. These text use cases are judged as candidates. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | economy | Anthropic supports high-throughput text use with Haiku 5.5. Only simple responses and short summaries are inferred here. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | capable (routine) | The Hydrogen model card documents text generation and structured output. The tier is limited to routine short text tasks. [Source](https://aistudio.google.com/docs/models/gemini-4-hydrogen), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 3.5 Flash-Lite / Google Gemini | economy | Google recommends Gemini 3.5 Flash-Lite for large-scale JSON extraction and summarisation. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, direct. Verify accuracy and completeness on representative inputs. |
| Gemini 3.1 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Mistral Large 4 / Mistral AI | capable | The same model card lists chat, structured output, and document Q&A. Exact workload performance needs evaluation. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | capable | Small 4 combines instruction following and coding, with structured output and document Q&A in the official card. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Ministral 3 (3B) / Mistral AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4 Pro / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| GLM-5.3 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash 1017 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| MiniMax M3.1 Flash / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |

## Code generation

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | frontier | Artificial Analysis evaluated GPT-6.3 Astra on FrontierCode-AA 2.0 in the Codex harness. [Source](https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence), checked 2026-12-15 | Benchmark, direct. Agent harness and reasoning mode affect results. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Fable 5.2 / Anthropic | frontier | Artificial Analysis reports an exact Fable 5.2 coding agent result on FrontierCode-AA 2.0. [Source](https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence), checked 2026-12-15 | Benchmark, direct. The result depends on the tested Claude Code harness. |
| Claude Opus 5.5 / Anthropic | frontier | Artificial Analysis reports Claude Opus 5.5 results on Terminal-Bench 4.0. [Source](https://artificialanalysis.ai/articles/claude-opus-5-5), checked 2026-12-15 | Benchmark, direct. Command-line tasks and the tested effort setting are only one coding environment. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | capable (routine) | Google recommends Hydrogen for routine code editing and parallel worker subagents. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 3.5 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 3.1 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Mistral Large 4 / Mistral AI | capable | Mistral positions Large 4 for agentic coding and lists structured output and function calling. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | capable | Small 4 combines instruction following and coding, with structured output and document Q&A in the official card. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Ministral 3 (3B) / Mistral AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4 Pro / DeepSeek | capable | DeepSeek documents the V4 Pro family for reasoning and code agents. Exact workload behavior depends on tools and thinking mode. [Source](https://api-docs.deepseek.com/updates/), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4.1 Flash / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| GLM-5.3 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash 1017 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| MiniMax M3.1 Flash / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |

## RAG / Q&A

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | capable | OpenAI lists Astra for demanding general work and data analysis. Task suitability is inferred from these documented capabilities. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Fable 5.2 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Opus 5.5 / Anthropic | capable | Anthropic recommends Opus 5.5 across general knowledge work. These text use cases are judged as candidates. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 3.5 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 3.1 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Mistral Large 4 / Mistral AI | capable | The same model card lists chat, structured output, and document Q&A. Exact workload performance needs evaluation. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | capable | Small 4 combines instruction following and coding, with structured output and document Q&A in the official card. [Source](https://docs.mistral.ai/models/mistral-small-4-0-26-03), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Ministral 3 (3B) / Mistral AI | economy | The exact Ministral 3B card lists chat, structured output and document Q&A. Only narrow tasks are assessed. [Source](https://docs.mistral.ai/models/ministral-3-3b-25-12), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4 Pro / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash / DeepSeek | Unknown | No task placement | Excluded from recommendations for this task. |
| GLM-5.3 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash 1017 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| MiniMax M3.1 Flash / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |

## Agentic / multi-step

| Model / inference provider | Tier | Evidence | Confidence and limitations |
|---|---|---|---|
| GPT-6.3 Astra / OpenAI | frontier | AA-Briefcase evaluates the exact model’s long-horizon agentic knowledge work. [Source](https://artificialanalysis.ai/evaluations/aa-briefcase), checked 2026-12-15 | Benchmark, direct. Knowledge-work harness results do not establish every tool chain’s reliability. |
| GPT-6.2 Sol / OpenAI | capable | OpenAI identifies Sol for balanced everyday work, coding and scaled agents. Routine text and retrieval tasks remain trial candidates. [Source](https://developers.openai.com/api/docs/guides/model-selection), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GPT-6 Luna / OpenAI | Unknown | No task placement | Excluded from recommendations for this task. |
| Claude Fable 5.2 / Anthropic | frontier | The exact model card describes long-horizon agents and multistep research. [Source](https://platform.claude.com/docs/en/models/fable-5-2/overview), checked 2026-12-15 | Provider documentation, direct. Confirm provider retention and tool constraints before routing production traffic. |
| Claude Opus 5.5 / Anthropic | frontier | AA-Briefcase evaluates Claude Opus 5.5 on multi-step agentic knowledge work. [Source](https://artificialanalysis.ai/evaluations/aa-briefcase), checked 2026-12-15 | Benchmark, direct. The reported setting includes a fallback and does not isolate every use case. |
| Claude Sonnet 5.5 / Anthropic | capable | Anthropic positions Sonnet 5.5 as a general intelligence and speed balance with tool use. The tier is a planning judgment. [Source](https://platform.claude.com/docs/en/models/overview), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Claude Haiku 5.5 / Anthropic | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 4 Carbon / Google Gemini | capable | Google describes Carbon as suited to advanced reasoning, coding and multi-step agents. We infer it is a candidate for document and text tasks. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Neon / Google Gemini | capable | Google positions Neon for faster reasoning with coding and tool use. The capable tier remains a judgment for these workload types. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 4 Hydrogen / Google Gemini | capable (routine) | Google recommends Hydrogen for routine code editing and parallel worker subagents. [Source](https://aistudio.google.com/docs/choosing-a-model), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Gemini 3.5 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Gemini 3.1 Flash-Lite / Google Gemini | Unknown | No task placement | Excluded from recommendations for this task. |
| Mistral Large 4 / Mistral AI | capable | Mistral positions Large 4 for agentic coding and lists structured output and function calling. [Source](https://docs.mistral.ai/models/mistral-large-4-0), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| Mistral Small 4 / Mistral AI | Unknown | No task placement | Excluded from recommendations for this task. |
| Ministral 3 (3B) / Mistral AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4 Pro / DeepSeek | capable | DeepSeek documents the V4 Pro family for reasoning and code agents. Exact workload behavior depends on tools and thinking mode. [Source](https://api-docs.deepseek.com/updates/), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| DeepSeek V4.1 Flash / DeepSeek | capable | DeepSeek’s December release notes identify the exact 1214 API snapshot as an agent capability update. [Source](https://api-docs.deepseek.com/updates/), checked 2026-12-15 | Provider documentation, judgment. Run an evaluation with your own prompts and acceptance criteria. |
| GLM-5.3 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| DeepSeek V4.1 Flash 1017 / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| MiniMax M3.1 Flash / Together AI | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 20B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
| GPT-OSS 120B / Groq | Unknown | No task placement | Excluded from recommendations for this task. |
