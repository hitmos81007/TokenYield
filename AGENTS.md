# TokenYield agent instructions

## Sources and approval

Read the available sources before each approved milestone. Apply them in this order.

1. Employer brief at `docs/Web Dev Assignment 2026 Credex.pdf` (private local copy). If absent, say so and flag employer-specific uncertainty.
2. Explicit owner-approved changes recorded in `docs/DECISIONS.md`.
3. `docs/specs/01_PRD.md`, `docs/specs/02_TRD.md`, `docs/specs/03_App_Flow.md`, `docs/specs/04_UI_UX_Design_Brief.md`, `docs/specs/05_Backend_Schema.md`, and `docs/specs/06_Implementation_Plan.md`.
4. Documented implementation decisions with rationale and evidence.

Check `docs/BUILD_STATUS.md` and `docs/SUBMISSION_CHECKLIST.md` for the review gate and exact deliverables. Build only the approved milestone and task. Agents must never independently implement a future milestone. Stop at the owner review gate. Explain substantive changes in a code walkthrough Mohit can follow.

## Product and design

Build a free, no-login, multi-workload LLM cost optimizer for the fictional Meterline. The six required features are persistent workload input, reviewable structured AI intake with manual fallback, a deterministic cost engine, results with explainable comparisons and levers, private lead capture with report email and abuse controls, and shareable sanitized reports with social previews. Keep email optional after results. Record any change in scope with owner approval.

Use the light-first original white and emerald design in the brief and decision record. Use Inter, tabular financial numbers, restrained neutral surfaces, accessible focus, keyboard navigation and reduced motion. Keep mobile layouts legible and charts backed by the same engine with text/table alternatives. Dark mode is outside the initial MVP.

## Engineering and evidence

- Use strict TypeScript, readable names and small, coherent modules. Validate untrusted inputs at their boundaries. Keep domain code independent of the network, UI and secrets.
- Compute all finance and recommendation outcomes deterministically. Use decimal/fixed-point arithmetic, round at display, reconcile levers and prevent double-counting. AI may structure intake only.
- Use official pricing with URL, actual checked date, exact model ID, applicable rate/mode and version. Ground task quality tiers in public benchmarks, leaderboards or provider documentation, and document judgment. Unknown rates or evidence stay unknown.
- Add meaningful automated tests for behavior and failure paths. Run lint, typecheck, tests, production build and relevant browser or integration checks. Record actual outcomes and unverified areas in TESTS and BUILD_STATUS. Release requires at least eight tests, with five engine tests including overlap and two intake validation tests, plus green CI and deployed mobile Lighthouse 85/90/90.
- Do not expose API keys, environment values, private customer data or the employer PDF. Keep credentials server-only. Validate and minimize data, secure private records, and require explicit consent for publishing reports. Apply limits and prove the hard daily LLM spend cap (at most $5) before enabling public AI.
- Do not purchase resources without approval. Disclose genuine AI assistance in the retrospective. Never fabricate implementation evidence, tests, prices, benchmarks, customer conversations, quotes, build-log entries or time. Keep six authentic dated entries and commits on five genuine days. Never fabricate or backdate commits.
- Preserve existing history and user changes. Use meaningful Conventional Commits. Review diffs for secrets and private files before staging. Push only to the confirmed remote with the owner's approval.
