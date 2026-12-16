# TokenYield decisions

## 2026-12-15 · Owner-approved visual direction

TokenYield adopts the light-first white and emerald palette specified in [the design brief](specs/04_UI_UX_Design_Brief.md). LifeLink-AI is a reference for typography, generous spacing, clarity of hero hierarchy and card weight. We inspected the owner's [stylesheet](https://github.com/hitmos81007/LifeLink-AI/blob/main/src/index.css), [hero](https://github.com/hitmos81007/LifeLink-AI/blob/main/src/components/Hero.tsx) and [navigation](https://github.com/hitmos81007/LifeLink-AI/blob/main/src/components/Navbar.tsx). TokenYield has its own brand treatment, palette, layout, report blueprint, and text. Inter is locally served. Keep accessible focus, visible states, reduced motion and tabular financial numbers. Dark mode is out of the initial MVP.

Use the owner's exact landing headline and subheadline. They meet the employer's 10-word and 25-word maxima. M0 links only to the available preview, methodology and FAQ. Later visualizations must consume the same deterministic engine output and expose assumptions, eligibility and accessible alternatives. The preview contains no financial figures.

## 2026-12-15 · M0 implementation choices

| Decision | Rationale |
|---|---|
| Single App Router app and pure domain code | One deployable unit while keeping the engine independent of React and server services. |
| Isolated decimal.js precision and rate strings | Rates enter without binary conversion. The baseline supports nonnegative safe-integer quantities and ordinary decimal prices up to 12 digits on each side of the point. Sixty significant digits preserve the largest intermediate exactly. Expected fractional scenario quantities enter with scenario math. |
| CSS primitives and native interactions | The M0 UI needs section links, cards and FAQ disclosure. Input controls will ship with workload entry, when labels, validation and supported values are known. |
| Local variable font | The Inter dependency supplies font files with no fetch at build time or third-party request from the landing page. |
| No app-level provider settings read in M0 | Keep future settings in the sample file. Add environment validation inside server-only adapters when those capabilities are implemented. Health currently checks the route only. |
| Compatible TypeScript release | TypeScript ESLint declares TypeScript below 6.1. Pin stable 6.0.3 within that range even though the registry offers a newer major. |
| Supported ESLint stack | Use ESLint 10 with the official Next core web vitals rules, React Hooks rules and TypeScript ESLint directly. The full Next preset pulls plugins whose peer ranges stop at the retired ESLint 9. |
| Maintain one project instruction file | Disable Next.js agent-rule and upgrade-message generation so development startup cannot rewrite the owner-reviewed AGENTS.md. |

## M1 implementation

| Decision | Rationale |
|---|---|
| Pinned USD text tariffs and exact host IDs | Reproducible estimates with explicit context cliffs, known modes and unresolved coverage. Documented rates and model-task judgments are checked against the two submission Markdown files in tests. |
| Declared current modes, separate traffic segments | Existing discounts belong in the baseline. Replacement and routing compete. Batch and cache can share requests only with a documented combined tariff. |
| Routine scope in evidence | Evidence for a narrow task supports routing the confirmed easy share. Full replacement requires suitable evidence for the whole workload. |
| Observed hits for unknown model-specific thresholds | The published Mistral and Together cache rates are useful when the current endpoint demonstrably hits. The engine does not transfer that observation to a different model. |
| CSS charts with matching values | Grouped spend bars and remaining-cost steps can render the same ledger with small client code. Exact values and marginal savings also appear as text and in the table. |
| Versioned local draft and tab-local report | Preserve unfinished form input without an account. Validate both at read time and keep confirmed analysis out of the public URL. |

## M2 implementation

| Decision | Rationale |
|---|---|
| Freeze accepted billing before scenario evaluation | Proposed cache, routing, batch, token volume and quality changes run against the same current expenditure. Explicit builder edits can establish a new baseline. |
| Independent pricing modes per placement | A routed model and the retained model can have different cache economics. Comparing four local billing combinations per placement avoids both shared-mode bias and a combinatorial search. |
| Budget for the full model token ceilings | A short user description and a requested response cap do not establish worst-case reasoning cost by themselves. Reserve the audited 483,533 microUSD ceiling transactionally before contacting Gemini. |
| Keep unknown extraction fields and require review | A schema-conformant response can still be wrong. Missing required values remain blank, inferred values retain their provenance, and the existing draft changes only after an explicit add or replace action. |
| Local browser fixtures and production defaults | Browser success coverage injects a controlled network response. No fixture route or mock success is present in the deployed endpoint. |
| Typed visual projections and qualitative playbook | Charts and playbook share the selected segments and signed outcomes. Risk and effort are reasoned qualitative judgments and are not duration estimates. |

## M3 implementation

| Decision | Rationale |
|---|---|
| Save a versioned, immutable public projection | Server recomputation rejects client totals. Preserve accepted billing, selected assumptions, signed outcomes and evidence. Generic labels remove a common source of inadvertent disclosure and make historical results independent of new catalog releases. |
| Separate consent, publication and contact | The preview explains the scope before publishing. Sharing requires no email. Lead requests store their own explicit purpose and consent after the link exists. |
| Reserve one email attempt in PostgreSQL | A durable claim, per-recipient and global quotas, and a provider idempotency key reduce duplicate delivery. An ambiguous outcome keeps its claim for operator review. |
| Keep on-demand public route and image uncached | Revoked snapshots stop resolving on the app immediately. Third-party copies and preview caches can persist; the share consent explains possession of the link grants access. |
| Verify using actual SQL behind an isolated browser fixture | The local bridge exercises compiled Next.js routes with the real migrations and substitutes the external gateway and sender only in the test process. Hosted acceptance still requires the actual service connections. |
| Defer intake and storage-disabled results code on the builder | The first deployed mobile builder audit measured 1,110 ms of total blocking time and 77 performance. Load the description workspace after selection and the inline results only when session storage is unavailable. Keep manual entry and its baseline estimate available on initial load. |
| Defer cross-route links and validate the static catalog once per server environment | The deployed audit loaded both landing and builder JavaScript before navigation. Disable eager route prefetch on the shared header and landing CTA. The browser uses the bundled, typed catalog that server rendering and CI validate. Draft input still undergoes runtime validation. |

## M3B implementation

| Decision | Rationale and evidence |
|---|---|
| Use Brevo with a transactional-only key | Mohit verified the configured sender and selected Brevo. The durable PostgreSQL send claim continues to control retries and duplicates. A scoped key returned 403 for unrelated account and sender lookup endpoints but sent the approved synthetic report successfully. The provider confirmed delivery. |
| Separate the Gemini transport grammar from full extraction validation | The original transport schema returned HTTP 400 from the real service. The more compact schema preserves required keys, value types and the outcome enum. Field enums, provenance rules and catalog checks still run after decoding. The revised prompt produced a validated extraction with explicit unknowns in protected Preview. |
| Reduce browser validation overhead without changing domain rules | Use Zod Mini for schemas on the builder's hot path, retain Zod's messages, and reuse each validated workload's cost instead of recomputing it. The cost engine still uses the same shared Decimal settings. |
| Release in stages | Verify the protected branch, promote reports and consented lead capture, then verify those paths on the no-login Production origin before promoting AI and email. Use the same server secret for quota identities on deployments sharing the database. |

## M4 implementation

| Decision | Reason |
|---|---|
| Browser-local CSV review | Accept documented usage totals with explicit column mapping. Combine compatible rows with exact integer arithmetic and pass only reviewed fields to the existing draft and engine. |
| Catalog-backed explorer and private print | Browse pricing outside the builder and pass a selected endpoint through tab-local storage. Render the current report's Decimal results in a print view that works before publication or lead capture. |
| Device-local funnel counts | Store only bounded aggregate counters and split sample from unclassified activity. A commercial funnel would require privacy-reviewed aggregate collection and reliable test separation. |
| Distinguish the new Luna tariff from unresolved conflicts | Apply the first-party long-context Luna band in a new catalog revision. Preserve the more specific Astra and Sol rates while their consolidated listings disagree. Historical public reports still resolve against their saved values. |

## M4C pricing and optional operations

- Use the higher documented spend rates for disputed OpenAI long-context output. Recalculate savings at each documented interpretation so a higher baseline cannot silently imply greater savings certainty.
- Serve the calculator in an opaque sandboxed iframe with no cross-window messaging. Expose CORS only for public font files needed by the embed. The main app denies framing.
- Require signed opt-in for report-specific price alerts. Preserve original snapshots and gate notification claims by an approved newer catalog and shared sending quotas.
- Reserve comparison spending using the shared application ledger and the paid-equivalent bound even with a billing-disabled provider project. Documented availability and successful metadata checks do not establish live inference.
