# M4 product and provider audit

## Product observations

The baseline audit ran fresh Chromium contexts at 360, 390, 768 and 1440 pixels on revision `9043919`. It captured the landing page, builder, description form, controlled AI review, results, scenario controls, playbook, publication preview and existing share page. The AI capture used a browser fixture. The audit sent no email and made no new public report.

| Observed friction | M4 response |
|---|---|
| At 390 px, entry modes filled two rows before the user saw a workload. The serious-inference finance workflow had no usage-file entry. | A compact three-choice control opens manual entry, Gemini intake or a lazy-loaded CSV review. |
| Finding a price required opening the builder, choosing a provider, and selecting a model. | Add **Model pricing** to the main navigation and keep it visible at mobile widths. Discovery is separate from the user's private draft. |
| Sharing started at about 1,158 px down the 390 px results screen. Keeping a copy of the selected scenario required publishing, copying individual values or using an unformatted print. | Place the private print action by **Edit workloads** and link **Share and email** from the report navigation. Continue to ask for explicit publication and contact consent. |
| The publish button looked available before the consent checkbox was selected. | Disable it until consent is checked. The server still enforces consent independently. |
| The first deployed audit found significant main-thread work before the user interacted with a workload or model card. | Defer builder advanced fields until first use, render six explorer cards initially, supply server-validated catalog data, and load task evidence and the simulator on demand. Search still covers all endpoints. Initial explorer JavaScript transfer fell from 216,109 to 151,489 bytes in the corresponding deployed Lighthouse samples. |

These observations are from product review. All three customer interviews are pending owner input.

## CSV evidence and boundaries

Use a full month of OpenAI **Activity data** for text completions with **Model** grouping. The map accepts a model identifier, requests, total input tokens and total output tokens. OpenAI documents the dashboard export and separately publishes the flattened completion usage fields used by the fixture, including `num_model_requests`. No private authenticated console export was obtained during M4. Column mapping handles header differences when the export includes these four quantities. Cost-only files and rows with reported audio or image activity are outside this import. [OpenAI dashboard export](https://help.openai.com/en/articles/20001072-exporting-monthly-usage-details-from-the-api-usage-dashboard) · [OpenAI usage data example](https://developers.openai.com/cookbook/examples/completions_usage_api)

The generic template is a TokenYield format. Exact duplicate rows are excluded by default and can be kept on purpose. Records with the same resolved endpoint and optional workload name are combined, then token totals are divided by requests and rounded to the nearest whole token. Review task, quality and current billing assumptions before analyzing. The importer holds the raw file in the page and saves only confirmed draft fields to browser storage.

## Price and evidence review · 2026-12-16

| Provider | Sources and audit outcome |
|---|---|
| OpenAI | The consolidated Standard table lists a GPT-6 Luna band above 272,000 input tokens at $0.20 input and $1.00 output per million, with $0.02 cached reads and $0.25/$0.50 cache writes. The earlier snapshot only had the short band. M4 adds the documented long band and applies the official half-rate Batch policy. Astra and Sol conflict across official sources. Above 272,000 input tokens, the consolidated table gives $80/$20 output per million for Astra/Sol, while the individual reference pages specify $60/$15. Keep the more specific endpoint tariffs pinned and disclose the conflict. [Pricing](https://developers.openai.com/api/docs/pricing) · [Batch](https://developers.openai.com/api/docs/guides/batch) · [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) · [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) |
| Anthropic | Checked the published Global and Batch tariff groups for Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 and the 512-token caching documentation. Haiku's long-band threshold is still separate. [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |
| Google | Reviewed the pricing and caching documentation for the Gemini 4 family and the Flash-Lite model page. Keep the documented future caching change out of the current snapshot. Flash-Lite cache costs still need storage inputs for a complete estimate. [Prices](https://aistudio.google.com/docs/pricing) · [Cache rules](https://aistudio.google.com/docs/caching) · [Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite#pricing) |
| Mistral | Checked Large 4, Small 4 and Ministral 3B model cards and the applicable Batch reference. Hold combined Batch and cache estimates until that interaction has an applicable documented rate. [Model pricing](https://docs.mistral.ai/inference/pricing/) · [Batch](https://docs.mistral.ai/inference/batch-processing) |
| DeepSeek | The first-party table still lists Flash and V4 Pro. The current Flash snapshot is V4.1-Flash-1214. The legacy identifiers route to an existing endpoint. Timing is missing from the estimator, so continue using peak rates. [First-party rates and availability](https://api-docs.deepseek.com/quick_start/pricing/) |
| Together | The serverless list still distinguishes GLM-5.3, the hosted DeepSeek 1017 endpoint and MiniMax M3.1 Flash. The newer hosted 1214 endpoint has its own price and is a separate listing. The text catalog does not assume the documented speech Batch discounts. [Serverless list](https://docs.together.ai/docs/serverless/models) · [Batch](https://docs.together.ai/docs/inference/batch/overview) |

The explorer uses the same task placements and minimum-quality predicate as the cost engine. Evidence stays categorical. It does not combine benchmark scores across harnesses or endpoints. Previously published reports retain the immutable version and values that were published.

## Operations check

The read-only hosted Supabase check found 483,533 microUSD in one ambiguous reservation and 4,126 microUSD settled against the 1,000,000 microUSD daily cap. The remaining 512,341 microUSD covered one new 483,533-microUSD reservation with 28,808 microUSD left until settlement, subject to the request quotas. The ambiguous reservation stays held. These are paid-equivalent guard values for the existing billing-disabled project. M4 changes no provider credentials, public integration flags, quotas, migrations or billing settings.
