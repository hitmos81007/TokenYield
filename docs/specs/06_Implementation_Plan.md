# TokenYield — Implementation & Verification Plan
Version 1.0 · 15 December 2026

## 1. Delivery strategy
50-hour planning budget; feature-complete by end of Day 4, remaining two days for real improvements, verification, customer research, documentation and interview readiness. Suggested allocation 40h core + 10h review; adapt actual daily hours to available time and record truthfully. Release assumed 15 Dec 2026, deadline 21 Dec 23:59 IST (release + 6 days); check the original message/form. Six actual log entries (15–20 Dec), commits on >=5 real distinct days. Do not backdate, pad or fake activity. Dec 21 protected submission buffer. Finish early without losing discipline evidence. No additional spending without owner approval; if email/domain/provider requirements cannot be met at zero cost, report blocker early.

## 2. Working rules for coding agents
Read assignment and six specs before each milestone; implement only approved scope; plan -> code -> tests -> actual evidence -> human review -> meaningful commit/push. Use small coherent batches, not one-shot generation. Preserve working paths and tests. No fabricated price, benchmark, interviews, metrics, delivery or test results; no hardcoded fake API responses in production. Mock dependencies only in tests, explicitly label synthetic sample. No private dependencies, templates, secrets or paid integrations without approval. Every report includes files changed, commands and actual results, assumptions/decisions, regressions, remaining blockers, next task, **Your action required**. Owner must be able to explain code; include a short walkthrough of every core milestone. Keep daily real BUILD_LOG entries matching git history; final required docs created at repo root. Do not prewrite fictional retrospective. Use conventional commits. No questions to recruiter during week: make reasoned assumptions and log them.

## 3. Milestones and hours
| Day / effort | Milestone | Outputs and acceptance |
|---|---|---|
| Day 1 Dec 15 · 10h (adjust for actual time) | M0 requirements, outreach, foundation and feasibility | New public repo; original PDF local/reference if permissible (do not publish recruiter material without permission); scaffolding, lint/typecheck/test scripts and CI green; feasibility gates for provider, email, DB, deployment; initiate 15–20 personalized interview invitations; catalog source inventory, at least first core engine test; first genuine build-log entry and commits. |
| Day 2 Dec 16 · 11h | M1 pricing + engine + manual input | Official pricing verified for six groups and genuine model tiers; evidence matrix; catalog validation; exact math, mutually exclusive substitution/routing, cache/batch compatibility, 20% hypothetical discount, 5+ substantive engine tests; manual workload builder with persistence and validation; first usable results. Interview slots in parallel. |
| Day 3 Dec 17 · 10h | M2 AI intake + visual analysis | Structured intake schema, inferred field review, bounded provider call and fallback (budget guard integrated before any public use); results KPI, waterfall, per-line grouped bars, composition, model cards, basic controls, scenario presets and action plan; no invented savings; mobile/keyboard review; at least 2 LLM validation tests; collect real conversations. |
| Day 4 Dec 18 · 9h | M3 storage, leads, sharing, deployment | Apply real DB migrations/RLS; atomic limits and spend reservations tested; publish unique sanitized report, dynamic OG/X metadata; lead form and actual transactional email to permitted external recipients; high/low CTAs; deployed MVP smoke/E2E incl manual when AI off. Feature complete only if all six mandatory features work. |
| Day 5 Dec 19 · 5h | M4 user feedback, refinement, bonus gate | Three real interviews complete and recorded with permission; implement concrete improvements based on evidence; test failure paths, mobile Lighthouse and accessibility; fix issues; optional CSV import or launch post only if P0 complete; genuine commit and daily log. |
| Day 6 Dec 20 · 5h | M5 final submission preparation | All root docs complete with correct formats and lengths; actual screenshots/demo; latest CI green; deployed smoke test and Lighthouse; reviewer checklist; code walkthrough practice, honest final retro and sixth log; genuine improvements/commits if needed. |
| Dec 21 | Protected buffer | Recheck live URL, CI, public repo, form details and submit by actual deadline. No risky new scope. |

50h total planned, not timesheet. If Day 1 begins late, redistribute within first four days; don't fake 10 hours. If a core gate fails, sacrifice P1/P2 rather than security, correctness or mandatory features. Customer outreach starts immediately, not after code. No need to delay working product until Day 6.

## 4. Milestone exit gates
M0: verified working dev stack, public repo + CI, provider/email feasibility evidence (real send test when available), honest budget plan and no secrets. M1: price/rule catalog and task evidence valid, deterministic engine passes invariants; no missing-rate recommendations; draft persists. M2: AI input schema validates, manual always works, all charts reconcile, meaningful interactions accessible. M3: deployed complete end-to-end manual and AI paths, real stored report/lead/email, public redaction, abuse controls and spend cap proven with concurrency tests; no fake green. M4: customer-driven fixes; deployed Lighthouse gates; bonus only after complete MVP. M5: exact deliverables present, all required word counts and source links, actual logs and green CI, demo, deployment accessible from fresh browser. For any failed gate state BLOCKED/PARTIAL with actual evidence and owner action.

## 5. Assignment rubric traceability
| Rubric / points | Evidence to earn marks |
|---|---|
| Entrepreneurial thinking 25 | 3 genuine paid-API user conversations; GTM channel economics and 100-user plan; $1M ARR model; landing copy; episodic North Star and metrics; feedback-driven product change |
| Engineering 15 | CI green, actual tests, deployed URL, mobile Lighthouse, secure architecture, meaningful git history |
| Thinking 15 | ARCHITECTURE data flow, 10k/day design, 5 real trade-offs in README, specific honest RETRO including broken prompt and reversal |
| Programming 15 | Strict TS, pure engine, readable modules, schemas, edge handling and testability; no main-path bugs |
| AI judgment 10 | Structured intake, inferred review, validated fallback, spend reservation, no LLM calculations, prompt evidence |
| Cost engine 10 | Official prices + task evidence, eligibility, exact ledger, no double-counting, honest assumptions, top options |
| Discipline 10 | Six real logs, commits on >=5 days, all six polished MVP features |

Target 90+ internally, not a predicted score. No padding documentation or test counts for automated reviewer. Focus on reproducible evidence.

## 6. Required submission files (exact root names)
| File | Required content / acceptance |
|---|---|
| README.md | 2–3 sentences product and audience; 3+ actual screenshots; demo video link; install/run/deploy/env vars; Decisions section with 5 actual trade-offs; live URL |
| ARCHITECTURE.md | Mermaid/ASCII system diagram; intake-to-report flow; stack rationale; bounded AI cost/latency; 10,000 reports/day scaling |
| BUILD_LOG.md | Exactly six daily entries using assignment format below, including real zero-hour day if relevant |
| RETRO.md | Five questions from pp.5–6: hardest bug; reversed decision; broken intake input and prompt evolution; AI tools and mistake caught; self-ratings discipline/code/design/problem solving/product thinking. Follow stated 150–400 words each; for Q5 include one-sentence reasoning each and supporting reflection without padding. |
| TESTS.md | Every automated test, filename, coverage, command; >=8 total, >=5 cost engine incl overlap, >=2 LLM validation; actual results |
| .github/workflows/ci.yml | lint, typecheck, tests each push main; latest green; build recommended |
| PRICING_SOURCES.md | Every supported model rate (input/output/cache/batch etc), official URL, checked date; context/eligibility notes |
| MODEL_TIERS.md | Per-task tier for each supported model, source and judgement notes; unknown evidence explicit |
| PROMPTS.md | Full actual system/user prompts, output schema, rationale, real failed iterations |
| GTM.md | 300–700 words; precise job/stage, trigger/search, specific communities, first 100 users in 30 days/no paid budget, Meterline-only channel, week-1 success metrics |
| UNIT_ECONOMICS.md | 300–700 words; margin/contract assumptions, CAC per GTM channel, report→call→paid conversion and profitability, $1M ARR in 18 months math |
| CUSTOMER_CONVERSATIONS.md | Three real 10–15 min conversations with paid-API users, 150–300 words each, role/stage/name or initials/spend, >=3 direct quotes each, surprise and actual product change |
| LANDING_COPY.md | Hero <=10 words, subheadline <=25 words, CTA, mocked social proof labelled if used, 5 real FAQs incl storage and accuracy |
| METRICS.md | 200–500 words; North Star, 3 input metrics, first instrumentation, change-direction threshold; episodic use not DAU |

BUILD_LOG exact format (example placeholders; never fabricate actual values):
```markdown
## Day 1 — 2026-12-15
**Hours worked:** [actual]
**Shipped today:** [actual]
**Learned:** [actual]
**Stuck on:** [actual]
**Tomorrow:** [actual plan]
```
Record contemporaneously every day. Six internal development specs belong under `docs/specs/` and do not replace these root deliverables.

## 7. Test prioritization
Mandatory cost tests: known baseline arithmetic; replacement vs routing exclusivity; cache write and hits; batch overlap/compatibility and no double-count invariant; committed discount after eligible cost. Additional: multi-line, zero spend, already efficient, context thresholds, unknown rates/quality, strict frontier, invalid inputs, negative savings, scenario adjustments. Intake tests: valid structured payload, invalid JSON/schema, unknown model, inferred values, timeout/cap fallback. Security/integration: concurrent reservations, daily rollover, rate limits, RLS, idempotency, sanitized report, dynamic OG, real email, provider failure. E2E: mobile/desktop, refresh persistence, accessible keyboard, manual path with AI disabled, high/low savings. Target 25–40 meaningful tests; coverage by behavior not raw count. Capture actual test outputs and CI URL. Verify source links and check dates again before submission.

## 8. Human actions (critical path)
- Create public repo/workspace and accounts; verify provider free quotas, billing disabled where intended, dedicated key; Supabase project and service-role handling; Vercel plan permitted use; email sender domain/recipient restrictions. Keep keys local and deployment env only.
- Recruit three real people paying for LLM APIs. Ask: what triggered cost concern, how they estimate volumes, current model switching/cache/batch practices, what would make them trust recommendations, what report would help them act, permission to quote. Do not solicit secrets. Capture real quotes, notes, and feedback-driven changes.
- Personally review each milestone, inspect generated code and run relevant tests; keep honest time and decisions; learn JS/TS, React state, API routes, pure engine and database/abuse controls. Reserve 60–90 minutes/day where practical (part of 50h), practice explaining trade-offs and actual bug fixes.
- Record demo with actual live flows and actual output; submit Google Form yourself with public repo and deployed URL after final verification.

## 9. Final checklist
All six core features working, public report/email actual delivery, no private data leakage, LLM cap <=$5, 6 provider families and defensible active model tiers, official rates/evidence, math reconciliation, real interview notes, all mandatory root files, 5+ genuine commit days/6 logs, green latest CI, mobile Lighthouse 85/90/90 minimum, 3+ screenshots + demo, live deployment tested in incognito, submission form completed before deadline. If a requirement remains unmet, disclose honestly and prioritize repair; never fake proof. No guarantee of selection.
