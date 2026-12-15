# TokenYield — UI/UX Design Brief
Version 1.0 · 15 December 2026

## 1. Product design goal
A polished financial intelligence tool, not a student dashboard. The core differentiator is interactive decision support: see where money goes, explore trade-offs, act on a reliable plan. Visuals must answer a question or support a decision. Do not add decorative charts, generic AI chatbot, fake testimonials, background videos or heavy animation. Original layout; no dashboard templates. Reference financial hierarchy of Stripe, simplicity of Vercel/Linear and model data presentation of Artificial Analysis, without copying assets or layout.

## 2. Visual system
Use the owner-approved light-first system in [DECISIONS.md](../DECISIONS.md). Take inspiration from LifeLink-AI's spacing, typography, hierarchy and professional cards. Original TokenYield components use comfortable white space, understated borders, restrained shadows, consistent radii and minimal Lucide icons. A subtle neutral grid or dot pattern may support the layout.

| Role | Colour |
|---|---|
| Primary page / card background | #FFFFFF |
| Secondary background | #F8FAF9 |
| Primary text | #18181B |
| Secondary text | #52525B |
| Muted text | #71717A |
| Borders | #E4E4E7 |
| Primary brand / positive savings | #047857 |
| Primary hover | #065F46 |
| Soft emerald accent | #D1FAE5 |
| Warning text | #92400E |
| Error text | #B91C1C |

Use locally served Inter, tabular numbers and explicit dollar and time units. Distinguish titles, section headings, metric values, descriptions and labels. Use a fluid hero scale, starting with a mobile-readable size and extending through a display size on desktop. Use a 4/8px spacing grid, 12–16px card radii and a 1280px maximum content shell. Use a 12-column desktop grid or proportionate equivalent, a six-column tablet grid where useful and one to two mobile columns with chart alternatives. Keep focus visible and avoid color-only encoding. Check text and control contrast against actual adjacent surfaces. Keep transitions subtle and support reduced motion. Dark mode is outside the initial MVP.

Avoid dark navy canvases, neon blue or cyan, cyberpunk styling, glow, excessive gradients, heavy glassmorphism, prebuilt dashboard templates, unnecessary motion and fabricated customer logos, quotes or statistics.

## 3. Landing page composition
1. Compact header (logo, Optimize, Models, Methodology); primary action.
2. Hero, exact concise copy from PRD; sample card alongside on desktop, stacked on mobile. Sample report must be labelled synthetic and use actual engine, with two meaningful toggles (e.g. caching, batching) and real recalculation.
3. How it works: Describe → Review → Optimize → Act. Brief original icons.
4. Small supported-provider strip and evidence promise (not partnership claim).
5. Three product benefits: quality-aware, transparent math, no login. Links to method/privacy.
6. FAQ (at least five real questions, including storage and accuracy) and final CTA. Any mocked social proof labelled; preferable omit unverified testimonials.

During M0, the landing exposes working in-page navigation and a labelled report design preview. The preview contains no financial data. Interactive samples and charts ship when their inputs can use validated, deterministic engine results.

## 4. Workload builder
Desktop main 8 cols + 4-col optional sticky summary; mobile stack. Intake mode tabs, clear instructional text, example chips with synthetic examples. Workload cards expandable with short summary (provider/model, task, monthly requests). Progressive disclosure for advanced assumptions. Required fields with visible labels, units, helper text; numeric controls accept typing (sliders optional, never only input mechanism). Inline validation and error summary. Provider/model picker searchable, active models grouped, show price hints only from catalog. Preserve focus during adding/deleting. Duplicate and remove with accessible labels; undo where feasible. Inferred fields show icon + text, source description snippet only in ephemeral review if necessary; unknown fields explicitly missing. Step indicator Input → Review → Results, manual path not artificially gated. Show calculation button and disclosure about local preview. No distracting visualization until valid data.

## 5. Results dashboard — centerpiece
### Layout
Top: report title and pricing checked date; Edit workload / Publish / Email actions. Summary KPI cards (current monthly, optimized monthly, annual potential, reduction %) plus separate hypothetical Meterline amount/toggle. Clear labels `estimated`, `USD`, `per month`, annual = 12× monthly. No unsupported "guaranteed" claims. Below: savings waterfall (7 columns) + spend composition (5); workload cards and model comparisons; scenario lab; implementation playbook; methodology/evidence drawer. On mobile, KPI 2-column if readable, waterfall and comparison table scroll or alternate accessible list, scenario controls stacked. Sticky mobile action only when doesn't obscure content.

### Visualization inventory (all linked to engine, not mock data)
| Visual | Question answered | Interaction and accessibility | Priority |
|---|---|---|---|
| Current vs optimized grouped bars per workload | Which line costs most and where can I save? | Click/keyboard select line, exact tooltips + table; consistent baseline and optimized scale | P0 |
| Savings waterfall | How does each lever change the bill? | Start/end and delta bars, zero line, negative contributions shown; expand math per stage; no overlapping savings | P0 |
| Spend composition (stacked bars / donut only if few categories) | Input vs output vs cache writes/read/storage | Select current/optimized; labelled legends and exact table; no 3D | P0 |
| Top-three model comparison | What alternatives are actually eligible? | Sort/filter by cost/tier, inspect evidence and conditions; fewer than 3 if evidence insufficient | P0 |
| Scenario lab | What if I change assumptions? | Presets + sliders/numeric fields, real recompute, visible assumption diff and reset | P1 (core basic toggles P0) |
| Savings range | How sensitive is result to hit rate/routing? | Conservative/expected/optimistic based on stated inputs; not confidence interval | P1 |
| Cost–quality scatterplot | What is the price/evidence trade-off? | Only comparable same-task benchmarks with source; otherwise tier vs cost categorical plot/table; tooltips & keyboard | P1 conditional |
| Action priority chart/list | What should I implement first? | Sort by savings/effort, show prerequisites and validation; effort qualitative, not fabricated measured hours | P1 |

Avoid redundant charts; waterfall and per-line bars are primary. Every chart uses same immutable computed result object and same currency formatting. Chart tooltips and table agree exactly (round only display). Labels/units/legends; avoid color-only; provide accessible summary, table view, reduced motion, keyboard controls. Loading skeletons preserve layout. At zero savings show honest empty/flat chart, not fake variation. Do not present model tiers as numerical benchmark scores unless actual comparable data. No mixing unrelated benchmark scales. Use lightweight SVG/CSS bars if library threatens mobile score; lazy load advanced visualizations.

### Scenario lab interaction
Provide preset Conservative / Expected / Optimistic with documented values based on current draft; don't invent confidence probabilities. User may adjust routing share, cache hit, batch eligibility, quality and committed discount. Show current values and assumptions beside controls, reset and compare original vs scenario. Recalculate synchronously via pure engine; debounce only expensive input update. Prevent impossible values and incompatible modes. Show disabled lever reason (e.g. unavailable pricing or minimum prefix). Changes do not alter published snapshots; publish new report after explicit notice. Keep initial results accessible without scenario exploration.

### Evidence drawer
Show official provider pricing URL and checked date, model ID, applicable limits and rates, benchmark/provider links and task-specific reasoning. Distinguish evidence strength, assumption and measured output. Expose excluded alternatives and why. Never generate recommendation reasons with LLM. Make source links accessible and open normally. Offer methodology and formula table.

### Action plan and CTA
Cards: change, incremental estimated savings from ledger, prerequisites, quality risk, validation steps, fallback. Order easy/no-regret actions before higher-risk changes; avoid guarantees. High savings >$1k/month prominent Meterline interest CTA; < $50 or efficient honest no-change/price-drop-interest; no sales pressure. All paths can save/share. Email modal has minimal fields, separate consent and clear public link notice. No dark patterns.

## 6. Model explorer & public report
Explorer: filters provider, task, tier, supported cache/batch, active status; input/output prices, context limit, checked date and evidence. Responsive table with accessible sort headers; no unnecessary chart wall. Link selected model to workload builder. Public report: executive summary first, per-line/lever details, assumptions and evidence; report version/checked date and "Analyze your own workload" CTA. Use generic labels and no contact data. Dynamic OG card 1200×630: logo, actual annual/monthly savings, date, estimated label, no private info. X metadata with summary_large_image. Test preview metadata on deployed URL. No images copied from competitors.

## 7. Accessibility and performance
Target WCAG 2.2 AA as design goal; verify rather than claim compliance. Semantic headings, labels, keyboard navigation, focus visible, skip link, dialog focus trap/return, screen-reader announcements for result updates (not every slider tick), chart data table, minimum 44px comfortable targets, adequate contrast, 200% zoom and responsive widths 360, 390, 768, 1024, 1440. Avoid layout shifts and unnecessary client JS. Prefer server-rendered landing/public reports; lazy load chart library and evidence panels. Use actual deployed mobile Lighthouse gates: Performance >=85, Accessibility >=90, Best Practices >=90; capture date, URL, environment and result. Target P>=90, A>=95, BP>=95 internally, not guarantee. No autoplay heavy assets.

## 8. Design review gate
Review at 360/390/1440 widths; primary task completed without instruction; no clipped labels; no chart contradicts engine; all controls functional; error/empty/loading states clear; actual public report/social card; no fabricated proof. Ask interviewees what they understand from report and where they hesitate. Incorporate real feedback, document changes and trade-offs. Capture real screenshots only after implementation.
