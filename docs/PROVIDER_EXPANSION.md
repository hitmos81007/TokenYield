# Provider expansion research

Checked 2026-12-20. These are candidate tariffs and integration notes. They are outside the deployed USD catalog and the optimizer's recommendation set.

## First candidates

| Inference provider | Developer and exact model | Standard USD per million text tokens | Limits, modes and evidence |
| --- | --- | --- | --- |
| Groq | OpenAI `openai/gpt-oss-20b` | $0.17 input, $0.09 cached input, $0.36 output | Published 131,072 context and 65,536 output. Cache rates are endpoint-specific. The Batch API advertises a 50% discount for supported jobs. Verify exact inclusion, cache overlap and paid-equivalent usage accounting before exposing either mode. The developer reports coding and reasoning evaluations on the weights. Groq's hosted output quality needs its own evidence before recommending it as a replacement. [Endpoint](https://console.groq.com/docs/model/openai/gpt-oss-20b), [caching](https://console.groq.com/docs/prompt-caching), [batch](https://console.groq.com/docs/batch), [developer evaluations](https://openai.com/index/introducing-gpt-oss/) |
| Groq | OpenAI `openai/gpt-oss-120b` | $0.33 input, $0.17 cached input, $0.71 output | Published 131,072 context and 65,536 output. Review endpoint usage fields, reasoning and parameter limits. Developer benchmarks are evidence for the published model and methodology. [Endpoint](https://console.groq.com/docs/model/openai/gpt-oss-120b), [developer evaluations](https://openai.com/index/introducing-gpt-oss/) |
| xAI API | xAI `grok-4.7` | $2 input, $0.50 cached input, $6 output for the lower band documented in the release notes | Published 500,000 context. The release notes show higher rates above 200,000 prompt tokens. Official pricing lists a 20% batch discount. Verify exact cutoff inclusion, reasoning billing and cache minimum before encoding the bands. Use published task evidence with the exact benchmark setup. [Endpoint](https://docs.grok.com/developers/models/grok-4.7), [pricing](https://docs.grok.com/developers/pricing), [release notes](https://docs.grok.com/developers/release-notes) |
| Cohere | Cohere `command-a-03-2025` | $2.50 input, $10 output | 256,000 context and 8,000 maximum output. The model card describes retrieval, tool use and multilingual capabilities. A recommendation requires verified task-specific evidence. Cache and batch rules remain unknown. [Endpoint](https://docs.cohere.com/docs/command-a), [model inventory](https://docs.cohere.com/docs/models) |

## Other prioritized providers

- **Cerebras.** The official inventory includes GPT OSS, Qwen and Inkling. Record developer and Cerebras-specific request ID separately and resolve the plan-specific tariff before implementing a quote. [Model inventory](https://inference-docs.cerebras.ai/models/overview), [pricing](https://www.cerebras.ai/pricing)
- **OpenRouter.** Store marketplace model slug, exact upstream provider or variant, and actual tariff separately. Default provider fallbacks prevent an unpinned route from establishing an exact comparison. Verify route-specific token, request and cache fees with fallbacks disabled before exposing a quote. [Provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)
- **Fireworks.** Review serverless tier, exact versioned endpoint, developer and cache billing separately. Confirm model-specific batch eligibility. [Pricing](https://fireworks.ai/pricing), [model library](https://fireworks.ai/models)
- **Perplexity.** Separate direct Search or Agent request charges from model token charges and any configured tool use before admitting an endpoint. A single flat token quote would omit relevant cost components. [Pricing](https://docs.perplexity.ai/docs/getting-started/pricing)

Azure OpenAI, Bedrock, Vertex AI, NVIDIA NIM and AI21 Labs remain queued. Do not infer cloud tariffs from model-developer rates. Record the deployment identifier, plan or region, currency, context rules, chargeable usage, cache and batch applicability, and dated task evidence first.

## API costs workspace

Keep this extension outside the assignment optimizer while the submission window is open. Start with separate, testable speech duration and character-count pricing strategies. Add SKU-tiered maps, image jobs, searches, embeddings, messages and email only after validating the relevant units, tiers, regional prices and free allowances. User-entered tariffs need explicit labels. Provider-specific LLM recommendations, cache/routing and Meterline assumptions do not apply to these services.
