# TokenYield — Product Requirements Document (PRD)
Version 1.0 · 15 December 2026 · Assignment implementation baseline

## 1. Source of truth and scope
Primary source: **Web Dev Assignment 2026 Credex.pdf**, pp. 1–8, Meterline (fictional company), LLM Cost Optimizer. The six documents in this package are proposed implementation specifications, not the employer's mandatory submission documents. The assignment takes precedence in a conflict. Do not describe planned features, prices, benchmarks, tests or customer feedback as completed or verified. Record changes in the actual build log.

## 2. Vision
TokenYield is a free, no-login LLM cost decision tool: understand spending, identify evidence-backed changes, experiment with assumptions, and act on a defensible savings plan. Meterline's business objective is qualified leads from high-value inefficient workloads; the user's objective is trusted cost reduction, not a forced sales funnel. Product name is provisional; availability/trademark not checked.

**Headline:** Cut your LLM bill without blindly cutting quality.
**Subheadline:** Explore transparent, evidence-backed savings across your AI workloads, with practical model recommendations and a clear optimization plan.
**Primary CTA:** Analyze my workload. **Secondary CTA:** Explore a sample report.

## 3. Target personas and jobs to be done
| Persona | Trigger | Job | Success |
|---|---|---|---|
| Technical founder at seed-stage B2B AI SaaS | Monthly bill spikes / runway review | Estimate credible savings without a migration project | A clear monthly/annual opportunity and next action |
| Engineering lead at a growing LLM application | Scaling support, RAG, extraction or agents | Compare models, latency constraints and pricing levers | Reproducible per-line savings and evidence |
| Developer responsible for a workload | New feature or provider change | Quickly test assumptions without sharing API keys or prompts | Editable model, token, cache and batch scenario |
| Finance / leadership reviewer | Receives shared report | Understand trade-offs and expected savings | Executive summary with accessible technical detail |

These are hypotheses, not interviewed customers. Validate with three real paid-API users (10–15 minutes each; three genuine direct quotes, spend, role, company stage, product change; 150–300 words each). Seek permission to record or quote; use initials if preferred. No synthetic interview notes. See assignment p. 7.

## 4. Competitive positioning
Initial research identified calculators (TrueFoundry, Metad Labs, LLMPrice, AICost, TokenGauge, LeaNLM), model intelligence (Artificial Analysis/BenchLM) and routing gateways (OpenRouter, Portkey, LiteLLM). Their documented feature coverage is not exhaustive; gaps are hypotheses. Differentiate through coherent workflows rather than claims of global novelty.

| Gap | Product response | Priority |
|---|---|---|
| Users struggle to supply tokens and volumes | Editable AI extraction, estimates marked, presets, manual fallback | P0 |
| Price comparisons ignore task fit | Evidence-backed task eligibility and trade-off cards | P0 |
| Discounts overlap or require prerequisites | Segmented deterministic engine with cost ledger and eligibility notes | P0 |
| Prices change and providers differ | Versioned official price catalog and provenance drawer | P0 |
| Reports do not support decisions | Quality-aware alternatives, interactive scenarios, actionable playbook | P0/P1 |
| Savings claims may be overconfident | Conservative/expected/optimistic scenarios, transparent assumptions, no-change outcomes | P1 |
| Business data may leak | Explicit public-report notice; no raw prompts or private contact data in reports | P0 |
| Data entry is burdensome | Validated usage CSV import if MVP gates pass | P2 |

P0 = mandatory/core trust; P1 = differentiated within four-day target; P2 = gated bonus.

## 5. Functional requirements
| ID | Requirement / acceptance |
|---|---|
| FR01 | Responsive landing page with a labelled synthetic interactive example, product value, six provider families, concise FAQ and clear CTA. No login. |
| FR02 | Multi-line manual form: current provider/model, requests/month, average input/output tokens, task type (chat, classification/extraction, summarization, code generation, RAG/Q&A, agentic/multi-step), quality requirement (must stay frontier, good enough, cheapest that works), repeated prefix share, batch-eligible share. Add/edit/duplicate/delete lines; validate and persist drafts across reloads. |
| FR03 | Support at least six required provider groups: OpenAI, Anthropic, Gemini, Mistral, DeepSeek, hosted open-weight provider. Target flagship/mid/small per group, verify real active identities and prices during submission week. Document any impossible first-party three-model requirement and hosted alternative without mislabelling. |
| FR04 | Optional advanced fields: currently applied caching/batch mode, expected hit rate, TTL, eligibility constraints, reasoning/output token assumptions, routing share, token-length multiplier. Defaults visible and editable; unknown values explicitly unknown, not silently zero. |
| FR05 | Plain-English server-side LLM intake; schema-validated structured draft, inferred-field labels and review before calculation. Timeout/error/invalid schema/cap -> editable manual path. No LLM in math, model ranking or report facts. Full prompt/schema in PROMPTS.md. |
| FR06 | Current monthly cost, full replacement alternatives, partial routing alternatives, provider-specific cache/batch costs and hypothetical 20% committed-capacity discount. Compute distinct segments and reconcile every incremental saving. Never stack unsupported discounts or sum mutually exclusive replacement/routing strategies. |
| FR07 | Results: current/optimized monthly spend, annual savings, per-line changes and reasons, top three eligible options (or honest fewer), lever contributions, source evidence, quality caveats, no-change results. Separate public-list savings from hypothetical Meterline discount. |
| FR08 | Interactive controls: lever toggles, scenario presets, cache-hit and routing share adjustments, batch eligibility and quality constraints; recalculate instantly using same deterministic engine. Explain which assumptions changed. Never show invented savings. |
| FR09 | Visual analytics: grouped spend bars, savings waterfall, workload cost composition, model option comparison, scenario range, optional accessible evidence scatterplot where comparable benchmark data exists. Every visual has textual/table alternative and units. |
| FR10 | Migration playbook: deterministic prioritized changes with estimated savings, prerequisites, risk, rollout validation and fallback. No claims of proven quality parity. |
| FR11 | Each finalized report has unique hard-to-guess public URL with explicit disclosure that models, volumes and savings are public; provide local preview before publishing. Public report contains sanitized data only; no raw intake/email/company. Rich dynamic OG image and X card metadata; share/copy actions. |
| FR12 | Optional email capture only after results; optional company, role, spend band. Real backend persists lead and sends transactional report email. Honest pending/failed states. High savings >$1,000/month -> prominent Meterline call-interest CTA; <$50/month or efficient -> honest message and price-drop-interest signup. No actual sales appointment promised for fictional company. |
| FR13 | IP rate limiting, bounded payload/output, server-only keys, atomic global daily LLM cost reservation and cap <= $5; fail closed on dependency errors. Manual use remains available. Rate limits apply to AI and lead forms. |
| FR14 | Accessibility, keyboard navigation, mobile-first responsive layout; deployed Lighthouse mobile Performance >=85, Accessibility >=90, Best Practices >=90. Aim higher but report actual scores. |
| FR15 | Optional launch post and CSV import only after all P0 flows pass. Live spot-check, scheduled alerts and embed widget deferred unless independently validated within budget. |

## 6. Success metrics and GTM hypotheses
North Star candidate: qualified, actionable reports completed (a completed report with at least one evidence-backed eligible action, or a high-value efficient assessment; define qualification precisely in METRICS.md). Track intake-to-report completion, evidence engagement, share/save conversion, qualified lead/call-interest conversion. Avoid DAU as primary metric for episodic tool. Instrument first-party privacy-safe events without raw prompts, email or detailed public report payload. Report only observed usage; distinguish simulated and actual metrics.

GTM: first 100 users via permission-respecting technical communities, direct personalized outreach and a launch post. Specify real communities/channels and channel time costs in GTM.md. Unit economics must include actual assumptions, margin, contract ARR, channel CAC, funnel thresholds and $1M ARR math; not invented revenue or customer traction. Three conversations are a critical path independent of code.

## 7. Non-goals
Actual model gateway or automatic migration; production prompt ingestion; authentication; paid billing; real Meterline booking integration without authorized endpoint; prediction of workload-specific quality from benchmarks alone; fabricated customer feedback or price alerts actually running. No dashboards copied from templates. Do not prioritize animation over performance.

## 8. Release gate
All FR01–FR14 core functionality passes deployed E2E; 6-day log / 5-day real commits; real customer conversations; all exact root files and CI; public repository and live URL; 3+ actual screenshots and demo link; no secrets; documented prices and evidence; mobile Lighthouse gates. Product complete by 18 Dec target, validation 19–20 Dec, deadline 21 Dec 23:59 IST if released 15 Dec. No promise of selection.
