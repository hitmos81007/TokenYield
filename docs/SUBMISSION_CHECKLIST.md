# Credex submission checklist

Source is the private employer PDF under `docs/`, pp. 1–8. Round 1 spans six days. The employer's deadline is six days after the actual release at 11:59 p.m. IST. If released 2026-12-15, submit by 2026-12-21 at 23:59 IST. Mohit confirms the original release date and form. Submit exactly one Google Form response with the public GitHub repo URL, reachable deployed URL, and all required files.

## Product acceptance

| Employer criterion | Evidence to collect | Current state |
|---|---|---|
| 1. Workload input, pp. 2–3 | Multiple lines with provider/model, monthly requests, average input/output tokens, one of six task types, one of three quality requirements, repeated prefix share and 24-hour batch eligibility. Persist across reloads. At submission verify current flagship, mid and smallest models across OpenAI, Anthropic, Google, Mistral, DeepSeek and a hosted open-weight provider. | Implemented local multi-workload builder and validated storage. DeepSeek has two verified first-party identities. Recheck prices and endpoints at submission. |
| 2. Plain-English intake, p. 3 | Structured, schema-validated LLM output. Mark inferred fields and review or edit before calculation. Prove failure, timeout and invalid output recover to manual entry and show the AI-disabled path. Full prompts in PROMPTS. | Verified real Gemini review in protected Preview and Production. Missing output remained blank and editable. Protected quota rejection and manual recovery were exercised. |
| 3. Deterministic engine, p. 3 | Baseline from official per-token rates, cheapest eligible model tiers by task, provider cache and batch pricing, routing with explained split, explicitly hypothetical 20% committed capacity. Show order and reconcile interactions and overlap. | Implemented to verified tariffs. Independent cache, batch, mixed routing and ledger arithmetic tests. |
| 4. Results, pp. 3–4 | Current monthly, optimized monthly and annual savings. Per-line models, changes, savings and reasons, top three options with trade-offs, lever contribution chart. Show prominent Meterline interest above $1,000/month and honest price-drop signup below $50 or for already efficient setups. | Private scenario dashboard, five financial views, signed attribution and playbook. M3 adds consented call and price-drop interest with strict public-rate thresholds. |
| 5. Lead capture and safety, p. 4 | Ask for email only after results, with optional company, role and spend band. Persist leads in a real backend and deliver a transactional report email. Per-IP limits and payload limits for lead and intake routes. Prove hard key spend at or below $5/day and document cap failure. | Verified Production lead persistence and Brevo delivery. Hosted concurrency, settlement, quotas and duplicate claims passed. Protected Preview rejected exhausted quota before a new reservation under the $1 operational cap. |
| 6. Shareable report, p. 4 | Unique public URLs, models/volumes/savings visible, email and company absent. Dynamic Open Graph image shows savings and Twitter/X metadata is present. Verify public view in a clean browser. | Verified Production publication and same-slug replay, a fresh no-login browser, privacy filtering and a dynamic 1200×630 PNG with social metadata. [Synthetic public report](https://credex-swart.vercel.app/r/p3gI4cVG1HX7On32e-8w7JT_) |
| Product journey and constraints, pp. 2–4 | Free and no login. Lead-interest flow after results. Original interface, allowed open tooling, strict TS and server-only LLM. No hardcoded or exposed secrets. Deployed mobile Lighthouse Performance ≥85, Accessibility ≥90, Best Practices ≥90. | All 18 final independent M4C mobile Lighthouse samples passed. Performance medians were 96 landing, 95 builder, 100 explorer, 100 shared report, 94 widget, and 98 embed. Accessibility and Best Practices were 100 in all samples. The Windows builder sample scored 83 Performance. [All samples](../TESTS.md) |

Bonus work requires a working MVP. The employer lists live spot-check, usage CSV import, price-change alerts, embeddable widget, and launch post.

M4 implements usage CSV import from text activity columns documented by OpenAI and the generic TokenYield template. The [M4 audit](M4_AUDIT.md) describes verified formats and the limit on dashboard-file verification.

M4C implements the embeddable calculator, optional pricing-alert processing, and protected aggregate metrics. Live model comparison remains gated when its endpoints cannot fit under the shared cap. [Bonus operations](BONUS_OPERATIONS.md) · [Launch post draft](../LAUNCH_POST.md)

The M4D comparison preflight confirmed both Flash-Lite model identifiers. The remaining shared budget could not fund the atomic pair reservation. Live comparison verification remains open. Protected price-alert verification passed with one Brevo-confirmed delivery, an updated report link, no duplicate send and a working signed unsubscribe. Production enrollment is enabled. The scheduled job is pinned to the explicitly approved `usd-2026-12-16.2` snapshot and passed a manual dispatch. [Verification](../TESTS.md)

## Required repository files

All filenames below are exact. Files are at the repo root except the specified workflow.

| File | Employer acceptance | Current state |
|---|---|---|
| `README.md` | 2–3 sentences on what was built and who it serves, 3+ actual screenshots, demo video link, install/run/deploy/environment instructions, five real Decisions trade-offs and live URL. | Product description, screenshots, live URL, setup and five trade-offs are present. Owner-recorded demo is pending. |
| `ARCHITECTURE.md` | Mermaid/ASCII diagram, intake-to-report data flow, stack choices, bounded LLM spend/latency, scale changes for 10,000 daily reports. | Technical write-up covers the implemented data flow, cost and latency limits, and scaling plan. |
| `BUILD_LOG.md` | Six authentic dated entries with exact Day heading and Hours worked, Shipped today, Learned, Stuck on, Tomorrow labels. Include any actual zero-hour day and reason. | File present. Day 1 awaits human confirmation. |
| `RETRO.md` | Answer all five questions in 150–400 words each per brief. Hardest bug and investigation, reversed decision and trigger, broken intake input and prompt evolution, honest AI usage and error caught, ratings from 1 to 10 on discipline, code quality, design, problem-solving and product thinking with one sentence explaining each rating. | Pending actual experiences. |
| `TESTS.md` | List every automated test, path, behavior and how to run. Minimum 8 overall, ≥5 engine including no double-counting and ≥2 validating LLM output. | Includes structured output validation, request safety, PostgreSQL transaction behavior, scenarios and browser workflows. |
| `.github/workflows/ci.yml` | Lint, type checking and tests on every push to main. Latest commit must be green. | Workflow runs local checks and production build. [M0 hosted pass](https://github.com/hitmos81007/TokenYield/actions/runs/49559012698). |
| `PRICING_SOURCES.md` | Every engine rate by provider/model/mode, units, official URL and real checked date. Include cache and batch rates where supported. | Submitted-format source inventory ships with M1 and is checked against the catalog. |
| `MODEL_TIERS.md` | Per-task quality tiers with public source per placement and judgment notes. | Dated task placements and explicit unknowns ship with M1. |
| `PROMPTS.md` | Full actual prompts/output schema, rationale and what failed during iteration. | Checked system message, catalog allowlist, user format and response schema. No live prompt failure fabricated. |
| `GTM.md` | 300–700 words covering exact job/stage, trigger/search, named communities, first 100 users within 30 days at no paid cost, Meterline-specific channel and week-one success metrics. | Working draft with hypotheses and acquisition targets. Customer validation remains pending. |
| `UNIT_ECONOMICS.md` | 300–700 words covering assumed contract value/margin, CAC by GTM channel, break-even report → call → paid rates, and $1M ARR in 18 months with math. | Working draft with explicit assumptions, math and sensitivity. |
| `CUSTOMER_CONVERSATIONS.md` | Three real 10–15 minute conversations, 150–300 words each, with identity or initials, role, company stage, approximate monthly spend, 3+ quotes each, surprise and actual product change. | Owner task, evidence pending. |
| `LANDING_COPY.md` | Headline ≤10 words, subheadline ≤25, primary CTA, social proof block with an explicit label if mocked, and five real FAQs including storage and accuracy. Avoid fabricated statistics and testimonials. Resolve the block through real authorized evidence or clearly labelled conceptual copy that makes no unsupported claims. | Working draft uses a labelled synthetic report as product evidence. |
| `METRICS.md` | 200–500 words covering a North Star and why, three input metrics, first instrumentation, numeric change-of-direction threshold, and episodic lead-gen fit. | Working draft explains local counts and the gap to a reliable cross-visitor funnel. |

## Submission and discipline

- [ ] Confirm the deadline and Google Form using the original release message.
- [ ] Submit one response with the confirmed public repo and reachable live deployment. The manual deployment is [credex-swart.vercel.app](https://credex-swart.vercel.app).
- [ ] Record six actual days and ensure commits land on at least five distinct days within the assignment window. Verify author dates locally with `git log --format=%ad --date=short`, using `Sort-Object -Unique` in PowerShell.
- [ ] Verify the latest CI run, all six feature paths, mobile Lighthouse thresholds, and actual report email delivery.
- [ ] Verify public report redaction and the hard daily spend cap under concurrent calls.
- [ ] Confirm every submitted file, actual screenshots, demo video and full pricing/evidence provenance. Keep the employer PDF, secrets and interview recordings private.

Rubric weights are entrepreneurial thinking 25, engineering 15, thinking 15, programming 15, AI judgment 10, cost-engine quality 10 and discipline 10.
