# TokenYield — Application Flow & User Journeys
Version 1.0 · 15 December 2026

## 1. Navigation map
| Route | Purpose | Data / access |
|---|---|---|
| `/` | Landing, interactive labelled sample, FAQ | Static public |
| `/optimize` | Workload builder: AI or manual, review and advanced options | Browser draft; AI request server-side |
| `/optimize/results` | Private local preview, interactive analysis and model comparisons | Browser confirmed inputs + catalog |
| `/models` | Searchable model catalog and evidence | Public versioned catalog |
| `/r/[slug]` | Published report: executive summary and technical breakdown | Public sanitized immutable snapshot |
| `/privacy` | Storage, sharing, AI handling, contact policy | Public |
| `/methodology` | Math, assumptions, evidence limitations, sources | Public |

No registration, sign-in, paywall or forced email. Navigation: logo/home, Optimize, Model explorer, Methodology. Mobile menu with keyboard/focus handling. Results sub-navigation: Overview, Workloads, Compare, Action plan. Use anchor/section links, not a complex nested router. Public reports read-only; "Explore your own scenario" copies only sanitized configuration into a new local draft, never changes the original.

## 2. Primary journey
```mermaid
flowchart TD
  L[Landing] --> S[Try labelled sample]
  L --> W[Workload builder]
  S --> W
  W --> M[Manual entry]
  W --> A[Describe in plain English]
  A --> P[Validate and extract]
  P -->|Error or cap| M
  P --> R[Review inferred values and unknowns]
  R --> M
  M --> V{Valid confirmed lines?}
  V -->|No| M
  V -->|Yes| D[Local interactive results]
  D --> E[Edit workload / scenario]
  E --> D
  D --> C[Model evidence / action plan]
  D --> H[Publish sanitized report after disclosure]
  H --> U[Unique public URL and social preview]
  D --> F[Save by email]
  F --> H
  U --> G[Optional private lead / transactional email]
  G --> T[Delivery state and relevant CTA]
```

## 3. Screen-level interaction contracts
### Landing
Hero with clear promise, primary CTA, secondary sample link. Small interactive labelled synthetic sample with a spend value and lever toggles; update amounts using actual engine with sample catalog/workload, never hard-coded changing numbers. If catalog not ready, don't ship interactive figures. Show example source/assumption notice, supported provider logos/text, how it works, privacy and five FAQs. No misleading social proof. All controls work without API keys. Mobile CTA visible without large hero animation.

### Workload builder
Choose Manual or Describe workload (same underlying draft). Manual form shows one clear workload card initially. Required fields per PRD; grouping: model/task, volumes/tokens, quality, repeated prefix and batch eligibility. Inline example and units. Add, duplicate, delete, reorder optional. Show totals only after inputs valid; a preview is labelled list-price estimate. Advanced controls collapsed with assumptions summary; current optimization state, cache hit/TTL and routing editable. LocalStorage draft version with migration/discard and explicit clear button; do not persist raw prose or email. Preserve valid lines after reload or failed request. Don't silently load malformed drafts. Max 20 lines. Validation on blur/submit, focus first error and inline descriptions. Confirm required assumptions before Calculate.

### AI intake and review
Text area includes real example and instruction not to paste secrets or private customer content. Send only description and allowed metadata, never full local storage. Pending indicator with cancel UI if feasible (server still accounts charge). Response maps into review cards, fields labelled Provided / Inferred / Unknown. Unknown required fields cannot silently pass; make editable. User confirms or edits all required fields, then chooses merge/replace if draft already exists. Error/timeout/invalid/cap: preserve manual draft, concise reason, no fake AI result. Retry explicitly, not automatic. Do not send sensitive raw prose to analytics or persist it. Explain provider processing in privacy notice.

### Results preview
Top row current monthly, optimized monthly, annual potential, reduction %; hypothetical Meterline toggle separated from public list-price savings. Workload tabs or dropdown when many lines. Waterfall reveals contributions and exact pricing/cost math on click or keyboard. Grouped spend bars, composition chart, top-three model comparisons and scenario controls with immediate recalc. Advanced scenario controls: routing share, cache-hit share, batch share, quality, optional discount. Changing these creates a new local scenario; save/share generates its own snapshot. Use clear chart units and accessible data table. Ineligible levers visible with reason. Already optimized or <$50 monthly: no inflated claims; offer price-drop-interest. >$1,000/month list-price savings: Meterline call-interest panel after result; no claim of real appointment. Model explorer linked with preserved context. CTA: Publish report / Email my report.

### Publication and share
Before publish, state public data includes model IDs, volumes, task-level cost and savings; names, email, company and raw descriptions are excluded. Labels may be sensitive; replace with generic Workload 1 etc by default. Show data preview and affirmative publish action. Server validates and recomputes, generates unguessable unique slug, saves immutable snapshot with catalog/quality versions. On failure retain preview and enable retry. Public report accessible without login, no contact data; no indexing by default (`noindex`), not a privacy guarantee; link preview must work. Share link copy success/failure, native share where supported, fallback copy. New scenario never silently mutates published report.

### Email / lead capture
Only after result; if not published, disclose publication and get consent before creating link. Email required, company/role/spend band optional, consent for sending report and separate optional marketing/price alert/call interest. Validate, rate-limit, store idempotently. Show email sent only after provider acceptance; distinguish accepted vs actual delivery where known. On failure show retry or copy link; do not block access to results. Call interest records private lead intent and honest notice fictional/demo; no fake calendar integration. Price-drop interest records consent only unless actual scheduled alert feature implemented and verified. No forced signup for export or share.

## 4. Error and edge-state matrix
| State | UI behavior |
|---|---|
| Empty draft | Sample/manual entry; disabled Calculate with explanation |
| Missing required field | Inline error, focus first invalid, preserve other lines |
| Unknown/retired model | Show unavailable and selection options, never guess price |
| Invalid cached/batch assumption | Clamp only with explicit user notice or reject; explain incompatibility |
| No eligible cheaper alternative | Retain current, explain quality/evidence limit |
| Zero or low cost | Absolute cost and honest status; percent N/A at zero baseline |
| Catalog unavailable | Last valid pinned version with notice if safe; otherwise no calculation |
| LLM offline/cap | Manual fallback; no lost data |
| Storage unavailable | Local results usable; publication unavailable with retry |
| Email unavailable | Report link still works; transparent state and retry |
| Invalid public slug | Accessible 404; link to Optimize |
| Published snapshot older than catalog | Display original checked date and optional recalculate in new draft |
| Offline | Local preview if catalog cached; no false publication/email success |

## 5. Acceptance walkthrough
Desktop and mobile: landing -> sample -> new multi-workload draft -> AI intake -> review inferred fields -> calculation -> toggle scenario -> evidence -> publish -> open public report in private browser -> verify OG/Twitter meta -> save via real email -> check private fields absent. Repeat manual-only with AI disabled. Test low/high/zero/efficient scenarios; refresh draft; keyboard-only journey; failure injection. Record actual observed outcomes in TESTS.md and build log. Do not claim failed routes as passed.
