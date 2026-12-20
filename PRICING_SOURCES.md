# Pricing sources

Snapshot `usd-2026-12-20.1` · Public USD text rates · 22 active documented endpoints, 7 inference providers

Prices are taken from the provider’s model and pricing documentation. Paid list estimates exclude taxes, contract credits, tool fees and other unmodeled charges. The CLI test compares these lines to the catalog.
Cache and batch rates describe modeled modes only. An absent mode does not imply free usage. OpenAI and Mistral batch cache compatibility is left disabled. DeepSeek V4, Mistral and Together require observed hits where the cache prefix floor is unpublished.

## OpenAI

- GPT-6.3 Astra (gpt-6.3-astra): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-16
- Prompt caching: write $10 (30 minutes) or $20 (12 hours) / read $0.40 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Batch: input $4 / output $20 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-16
- Batch prompt caching: unavailable in this modeled band.
- Long-context (above 272000 input tokens, entire request): input $16 / output $80 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Long-context Prompt caching: write $20 (30 minutes) or $40 (12 hours) / read $0.80 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Long-context Batch: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-16
- Long-context Batch prompt caching: unavailable in this modeled band.
- Conflicting alternate long-context output: $60 Standard and $30 Batch per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-16. Input and cache rates agree.
- Availability and context: active; 1050000 combined tokens; input limit 922000, output limit 128000 — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-16
- Conditions: Batch caches are excluded from the estimate. Confirm prefix retention and write behavior on the chosen endpoint. OpenAI Standard text rates. Count billable reasoning in output. Fast, Ultrafast, Flex and tool charges are outside this estimate.

- GPT-6.2 Sol (gpt-6.2-sol): input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.2-sol — checked 2026-12-16
- Prompt caching: write $2.50 (30 minutes) or $5 (12 hours) / read $0.10 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Batch: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.2-sol — checked 2026-12-16
- Batch prompt caching: unavailable in this modeled band.
- Long-context (above 272000 input tokens, entire request): input $4 / output $20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Long-context Prompt caching: write $5 (30 minutes) or $10 (12 hours) / read $0.20 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Long-context Batch: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-16
- Long-context Batch prompt caching: unavailable in this modeled band.
- Conflicting alternate long-context output: $15 Standard and $7.50 Batch per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.2-sol — checked 2026-12-16. Input and cache rates agree.
- Availability and context: active; 1050000 combined tokens; input limit 922000, output limit 128000 — https://developers.openai.com/api/docs/models/gpt-6.2-sol — checked 2026-12-16
- Conditions: Batch caches are excluded from the estimate. Confirm prefix retention and write behavior on the chosen endpoint. OpenAI Standard text rates. Count billable reasoning in output. Fast, Ultrafast, Flex and tool charges are outside this estimate.

- GPT-6 Luna (gpt-6-luna): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching: write $0.125 (30 minutes) or $0.25 (12 hours) / read $0.01 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Batch: input $0.05 / output $0.25 per 1M tokens — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-16
- Batch prompt caching: unavailable in this modeled band.
- Long-context (above 272000 input tokens, entire request): input $0.20 / output $1.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Long-context Prompt caching: write $0.25 (30 minutes) or $0.50 (12 hours) / read $0.02 per 1M tokens (minimum cacheable prefix 1024 tokens) — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-16
- Long-context Batch: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-16
- Long-context Batch prompt caching: unavailable in this modeled band.
- Availability and context: active; 1050000 combined tokens; input limit combined window, output limit 128000 — https://developers.openai.com/api/docs/models/gpt-6-luna — checked 2026-12-16
- Conditions: Batch caches are excluded from the estimate. Confirm prefix retention and write behavior on the chosen endpoint. OpenAI Standard text rates. Count billable reasoning in output. Fast, Ultrafast, Flex and tool charges are outside this estimate.

## Anthropic

- Claude Fable 5.2 (claude-fable-5-2): input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Prompt caching: write $10 (5 minutes) or $16 (1 hour) / read $0.20 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Batch: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Batch prompt caching: write $5 (5 minutes) or $8 (1 hour) / read $0.10 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 128000 — https://platform.claude.com/docs/en/models/fable-5-2/overview — checked 2026-12-15
- Conditions: Global Message Batches can combine with prompt caching. Cache rates reflect the same Batch discount. Global text rates. Adaptive thinking is always on and billed as output. Anthropic documents a 30-day retention requirement and restricted forced tool choices.

- Claude Opus 5.5 (claude-opus-5-5): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Prompt caching: write $5 (5 minutes) or $8 (1 hour) / read $0.20 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Batch: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Batch prompt caching: write $2.50 (5 minutes) or $4 (1 hour) / read $0.10 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 128000 — https://platform.claude.com/docs/en/models/overview — checked 2026-12-15
- Conditions: Global Message Batches can combine with prompt caching. Cache rates reflect the same Batch discount. Global Claude API rates. Include provider-billed thinking in output. Regional, priority and tool charges are excluded.

- Claude Sonnet 5.5 (claude-sonnet-5-5): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Prompt caching: write $2.50 (5 minutes) or $4 (1 hour) / read $0.10 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Batch: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Batch prompt caching: write $1.25 (5 minutes) or $2 (1 hour) / read $0.05 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 128000 — https://platform.claude.com/docs/en/models/overview — checked 2026-12-15
- Conditions: Global Message Batches can combine with prompt caching. Cache rates reflect the same Batch discount. Global Claude API rates. Include provider-billed thinking in output. Regional, priority and tool charges are excluded.

- Claude Haiku 5.5 (claude-haiku-5-5): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Prompt caching: write $0.125 (5 minutes) or $0.20 (1 hour) / read $0.01 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Batch: input $0.05 / output $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Batch prompt caching: write $0.0625 (5 minutes) or $0.10 (1 hour) / read $0.005 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Long-context (above 100000 input tokens, entire request): input $0.50 / output $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Long-context Prompt caching: write $0.625 (5 minutes) or $1 (1 hour) / read $0.05 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Long-context Batch: input $0.25 / output $1.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-15
- Long-context Batch prompt caching: write $0.3125 (5 minutes) or $0.50 (1 hour) / read $0.025 per 1M tokens (minimum cacheable prefix 512 tokens) — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-15
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 128000 — https://platform.claude.com/docs/en/models/overview — checked 2026-12-15
- Conditions: Global Message Batches can combine with prompt caching. Cache rates reflect the same Batch discount. Global Claude API rates. Include provider-billed thinking in output. Regional, priority and tool charges are excluded.

## Google Gemini

- Gemini 4 Carbon (gemini-4-carbon): input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-carbon — checked 2026-12-15
- Prompt caching: read $0.20, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- Batch: input $2 / output $10 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-carbon — checked 2026-12-15
- Batch prompt caching: read $0.10, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1048576 combined tokens; input limit combined window, output limit 65536 — https://aistudio.google.com/docs/models/gemini-4-carbon — checked 2026-12-15
- Conditions: Implicit caching in Standard and Batch. Estimate reserves a 2,050-token uncached tail. No storage charge in the checked tier. Paid text rates include thinking tokens. Excludes long decode and grounding. Google documents a cache billing change for 2027-01-12.

- Gemini 4 Neon (gemini-4-neon): input $3 / output $15 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-neon — checked 2026-12-15
- Prompt caching: read $0.15, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- Batch: input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-neon — checked 2026-12-15
- Batch prompt caching: read $0.075, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1048576 combined tokens; input limit combined window, output limit 65536 — https://aistudio.google.com/docs/models/gemini-4-neon — checked 2026-12-15
- Conditions: Implicit caching in Standard and Batch. Estimate reserves a 2,050-token uncached tail. No storage charge in the checked tier. Paid text rates include thinking tokens. Excludes long decode and grounding. Google documents a cache billing change for 2027-01-12.

- Gemini 4 Hydrogen (gemini-4-hydrogen): input $1.50 / output $7.50 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-hydrogen — checked 2026-12-15
- Prompt caching: read $0.075, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- Batch: input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing#gemini-4-hydrogen — checked 2026-12-15
- Batch prompt caching: read $0.0375, cache miss billed as ordinary input per 1M tokens (minimum cacheable prefix 4096 tokens) — https://aistudio.google.com/docs/caching — checked 2026-12-15
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1048576 combined tokens; input limit combined window, output limit 65536 — https://aistudio.google.com/docs/models/gemini-4-hydrogen — checked 2026-12-15
- Conditions: Implicit caching in Standard and Batch. Estimate reserves a 2,050-token uncached tail. No storage charge in the checked tier. Paid text rates include thinking tokens. Excludes long decode and grounding. Google documents a cache billing change for 2027-01-12.

- Gemini 3.5 Flash-Lite (gemini-3.5-flash-lite): input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing — checked 2026-12-15
- Prompt caching: unavailable in this modeled band.
- Batch: input $0.15 / output $1.25 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing — checked 2026-12-15
- Batch prompt caching: unavailable in this modeled band.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1114112 combined tokens; input limit 1048576, output limit 65536 — https://aistudio.google.com/docs/models/gemini-3.5-flash-lite — checked 2026-12-15
- Conditions: Published cache reads are $0.03/M Standard and $0.015/M Batch. Explicit storage is $1/M token-hours. Flash-Lite cache estimates are disabled until cache type and storage usage are captured. Paid API list rates and separately bounded input and output. Includes billed thinking tokens in output.

- Gemini 3.1 Flash-Lite (gemini-3.1-flash-lite): input $0.25 / output $1.50 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.1-flash-lite#pricing — checked 2026-12-20
- Prompt caching: unavailable in this modeled band.
- Batch: input $0.125 / output $0.75 per 1M tokens — https://aistudio.google.com/docs/models/gemini-3.1-flash-lite#pricing — checked 2026-12-20
- Batch prompt caching: unavailable in this modeled band.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1114112 combined tokens; input limit 1048576, output limit 65536 — https://aistudio.google.com/docs/models/gemini-3.1-flash-lite — checked 2026-12-20
- Conditions: Published text cache reads are $0.025/M Standard and $0.0125/M Batch. Storage is $1/M token-hours Standard and $0.50/M token-hours Batch. Estimates exclude caching until storage usage is modeled. Paid text API list rates. Output includes billed thinking tokens. Provider separately bounds input and output.

## Mistral AI

- Mistral Large 4 (mistral-large): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/models/mistral-large-4-0 — checked 2026-12-15
- Prompt caching: read $0.07, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-15
- Batch: input $0.35 / output $1.05 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-15
- Batch prompt caching: unavailable in this modeled band.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit see host documentation — https://docs.mistral.ai/models/mistral-large-4-0 — checked 2026-12-15
- Conditions: Published model-specific cached rate or official 10%-of-input fallback. Prefix eligibility needs observed hits. Batch cache compatibility is unverified. Text token rates. Enter provider-billed token counts. No priority, residency, or tool fees modeled.

- Mistral Small 4 (mistral-small-2603): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/models/mistral-small-4-0-26-03 — checked 2026-12-15
- Prompt caching: read $0.015, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-15
- Batch: input $0.075 / output $0.30 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-15
- Batch prompt caching: unavailable in this modeled band.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 256000 combined tokens; input limit combined window, output limit see host documentation — https://docs.mistral.ai/models/mistral-small-4-0-26-03 — checked 2026-12-15
- Conditions: Published model-specific cached rate or official 10%-of-input fallback. Prefix eligibility needs observed hits. Batch cache compatibility is unverified. Text token rates. Enter provider-billed token counts. No priority, residency, or tool fees modeled.

- Ministral 3 (3B) (ministral-3b-2512): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/models/ministral-3-3b-25-12 — checked 2026-12-15
- Prompt caching: read $0.01, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-15
- Batch: input $0.05 / output $0.05 per 1M tokens — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-15
- Batch prompt caching: unavailable in this modeled band.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 256000 combined tokens; input limit combined window, output limit see host documentation — https://docs.mistral.ai/models/ministral-3-3b-25-12 — checked 2026-12-15
- Conditions: Published model-specific cached rate or official 10%-of-input fallback. Prefix eligibility needs observed hits. Batch cache compatibility is unverified. Text token rates. Enter provider-billed token counts. No priority, residency, or tool fees modeled.

## DeepSeek

- DeepSeek V4 Pro (deepseek-v4-pro): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-15
- Prompt caching: read $0.044, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://api-docs.deepseek.com/guides/kv_cache/ — checked 2026-12-15
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 384000 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-15
- Conditions: Best-effort implicit disk cache. The V4 guide does not publish a stable prefix floor. Current endpoint cache savings require observed hits. No verified batch rate. First-party snapshot DeepSeek-V4-Pro-0813. Conservative peak-only rates. Off-peak needs traffic timing and the provider holiday calendar. Include billed reasoning in output.

- DeepSeek V4.1 Flash (deepseek-flash): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-15
- Prompt caching: read $0.006, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://api-docs.deepseek.com/guides/kv_cache/ — checked 2026-12-15
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit 384000 — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-15
- Conditions: Best-effort implicit disk cache. The V4 guide does not publish a stable prefix floor. Current endpoint cache savings require observed hits. No verified batch rate. First-party snapshot DeepSeek-V4.1-Flash-1214. Conservative peak-only rates. Off-peak needs traffic timing and the provider holiday calendar. Include billed reasoning in output.

## Together AI

- GLM-5.3 (zai-org/GLM-5.3): input $1.26 / output $3.96 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Prompt caching: read $0.234, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.together.ai/docs/inference/chat/prompt-caching — checked 2026-12-15
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1048575 combined tokens; input limit combined window, output limit see host documentation — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Conditions: Together does not publish a stable prefix minimum. Cache estimates require evidence of hits on this endpoint. No batch discount for these text models. Standard serverless text rates for this host. Use host-billed output including any reasoning. Fast, Spot and US-only are outside the snapshot.

- DeepSeek V4.1 Flash 1017 (deepseek-ai/DeepSeek-V4.1-Flash-1017): input $0.30 / output $1.20 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Prompt caching: read $0.006, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.together.ai/docs/inference/chat/prompt-caching — checked 2026-12-15
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1000000 combined tokens; input limit combined window, output limit see host documentation — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Conditions: Together does not publish a stable prefix minimum. Cache estimates require evidence of hits on this endpoint. No batch discount for these text models. Standard serverless text rates for this host. Use host-billed output including any reasoning. Fast, Spot and US-only are outside the snapshot.

- MiniMax M3.1 Flash (MiniMaxAI/MiniMax-M3.1-Flash): input $0.15 / output $0.60 per 1M tokens — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Prompt caching: read $0.015, cache miss billed as ordinary input per 1M tokens (prefix floor unpublished, observed hits required for this model) — https://docs.together.ai/docs/inference/chat/prompt-caching — checked 2026-12-15
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 1048576 combined tokens; input limit combined window, output limit see host documentation — https://docs.together.ai/docs/serverless/models — checked 2026-12-15
- Conditions: Together does not publish a stable prefix minimum. Cache estimates require evidence of hits on this endpoint. No batch discount for these text models. Standard serverless text rates for this host. Use host-billed output including any reasoning. Fast, Spot and US-only are outside the snapshot.

## Groq

- GPT-OSS 20B (openai/gpt-oss-20b): input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-20
- Prompt caching: unavailable in this modeled band.
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 131072 combined tokens; input limit combined window, output limit 65536 — https://console.groq.com/docs/model/openai/gpt-oss-20b — checked 2026-12-20
- Conditions: Published cached input is $0.09/M. Automatic cache and batch rates are excluded until exact model eligibility and overlap rules are verified. Groq-hosted text estimates exclude external tools. The developer’s benchmarks do not establish quality under Groq’s serving configuration.

- GPT-OSS 120B (openai/gpt-oss-120b): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-20
- Prompt caching: unavailable in this modeled band.
- Batch: no applicable verified discount modeled.
- No separate long-context rate is modeled for this endpoint.
- Availability and context: active; 131072 combined tokens; input limit combined window, output limit 65536 — https://console.groq.com/docs/model/openai/gpt-oss-120b — checked 2026-12-20
- Conditions: Published cached input is $0.17/M. Automatic cache and batch rates are excluded until exact model eligibility and overlap rules are verified. Groq-hosted text estimates exclude external tools. The developer’s benchmarks do not establish quality under Groq’s serving configuration.

## Documented coverage exceptions

DeepSeek’s first-party pricing lists two current API identities, Flash and V4 Pro. Older chat/reasoner aliases do not supply a third distinct model. Together hosts an eligible DeepSeek V4.1 Flash 1017 snapshot under a different API ID, with a distinct version and host. This is not counted as a third first-party model.
DeepSeek off-peak is published but excluded from optimization because timing is not collected. For Flash, off-peak input $0.15 / output $0.60 / read $0.003 per 1M. For Pro, off-peak input $0.66 / output $1.98 / read $0.022 per 1M. [DeepSeek peak schedule](https://api-docs.deepseek.com/quick_start/pricing/).
Together’s documented 50% batch discount currently covers listed speech models. The text endpoints here generate no batch savings. [Together batch prices](https://docs.together.ai/docs/inference/batch/overview).
Gemini 4 Argon redirects to Carbon and is excluded. Gemini documents a cache write change effective 2027-01-12. Refresh the snapshot before using it for that pricing period. [Gemini caching terms](https://aistudio.google.com/docs/caching).

Astra and Sol estimates use the higher documented rates from the consolidated pricing page. The optimizer reruns alternate published rates and shows the range of estimated savings. Higher baseline spend can increase estimated savings. The historical public snapshot retains the rates at publication.
