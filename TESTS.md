# TokenYield test evidence

## Baseline unit tests

Run all tests with `npm run test`, or run the foundation suite with `npm run test -- tests/engine/baseline.test.ts`. Prices in the fixture are synthetic.

| File | Cases |
|---|---|
| `tests/engine/baseline.test.ts` | Known monthly total with distinct input/output rates. Zero requests. Exact sub-cent decimal arithmetic. Full precision at the supported magnitude against a scaled BigInt calculation. |
| `tests/engine/baseline.test.ts` | Rejection of negative requests, fractional tokens, unsafe integers, infinite tokens, negative prices, malformed rates and excessive price precision (seven parameterized cases). |

The 11 cases above cover the baseline, its units and validation boundaries. The planned assignment overlap, provider rule, LLM validation, security and service integration tests remain open. This suite does not complete the employer's required test mix.

## Local checks on 2026-12-15

| Command | Result |
|---|---|
| `npm ci` | Passed from the regenerated lockfile on Windows. The registry audit reported 0 known vulnerabilities. |
| `npm run lint` | Passed with zero warnings. |
| `npm run typecheck` | Passed Next route type generation and strict TypeScript. |
| `npm run test` | 1 file, 11 passed, 0 failed. |
| `npm run build` | Passed. Static landing and brand icon, with an on-demand health route. |
| `npm run dev -- --hostname 127.0.0.1 --port 3000` | Started. Both `/` and `/api/health` returned HTTP 200. Health returned only `{"status":"ok"}`, with `Cache-Control: no-store`. |
| `npm run start -- --hostname 127.0.0.1 --port 3001` | The final production build served both routes with HTTP 200 and passed all four browser checks. |
| `git diff --check` and `git diff --cached --check` | Passed with the foundation staged. The PDF was ignored and the only staged environment file was `.env.example`. |

Headless Chrome 158.0.8127.108 at viewport sizes 360×800, 390×844, 768×1024 and 1440×1000 passed viewport/scroll width checks, primary anchors, keyboard skip link and focus, and the FAQ disclosure on Space/Enter. Inter loaded locally. The white theme persisted under dark OS preference and transitions were disabled under reduced motion. No page exceptions, console errors or external requests were observed. Captures were reviewed at all four widths. The final full-page screenshots are named `tokenyield-m0-360.png`, `tokenyield-m0-390.png`, `tokenyield-m0-768.png` and `tokenyield-m0-1440.png` in the Codex visualizations folder. To reproduce manually, use Chrome device mode with those widths, emulate both preferences, and tab from the skip link through the navigation, actions and FAQ. The preview contains no financial data.

The default sandbox blocked registry DNS and Windows loopback access. The approved elevated checks resolved both. The initial full Next ESLint preset had unsupported peers with current ESLint and flagged root navigation and the anonymous PostCSS export. The final direct plugin configuration, Next Link and named export passed after a clean install.

### Contrast checks

Contrast ratios use the computed WCAG relative luminance of the specified sRGB colours.

| Foreground | Background | Ratio |
|---|---|---|
| #18181B text | white / secondary | 17.72:1 / 16.90:1 |
| #52525B supporting text | white / secondary | 7.73:1 / 7.37:1 |
| #71717A muted text | white / secondary | 4.83:1 / 4.61:1 |
| White label / #047857 focus and accent | #047857 button / white | 5.48:1 |
| #047857 focus and accent | secondary | 5.23:1 |
| White label | #065F46 button hover | 7.68:1 |
| #065F46 icon | soft emerald | 6.78:1 |

Warning and error colours are reserved. They yield 6.76:1 and 6.17:1 respectively on the secondary surface. Thin neutral borders are decorative. Control labels and visible focus carry their meaning. These comparisons cover the measured pairs. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

M0 hosted checks passed on commit `598cb0f`. [Hosted CI](https://github.com/hitmos81007/TokenYield/actions/runs/49559012698).

## M1 verification

Use `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`. To exercise the verified production build, run `npm run start -- --hostname 127.0.0.1 --port 3000`, then `npm run test:browser` in another shell with Chrome installed. Set `TOKENYIELD_URL` for a different base URL. Set `TOKENYIELD_SCREENSHOTS` to an existing writable artifact location to capture the builder and private report at 390px and 1440px.

| File | Coverage |
|---|---|
| `tests/engine/baseline.test.ts` | All 11 M0 baseline tests preserved. |
| `tests/engine/optimizer.test.ts` | Hand-calculated $16 baseline, $13.55 cache, $10.775 disjoint batch/cache and $10.1625 combined tariff. Zero usage, cache minimum and retention, no-benefit or unsupported modes, current batch and cache state, documented combined billing, cache hit confirmation, monotonic high volume. Routing 0/35/100%, mutually exclusive replacement, frontier/proxy and context/capability filters, tied alternatives, replacement cache rates, invalid inputs, request conservation, monthly ledger, annual savings and one Meterline discount. |
| `tests/catalog/catalog.test.ts` | Provider coverage and model identity, duplicate prevention, invalid monetary or context terms, missing evidence, exact pricing cliffs, and snapshot comparison of both evidence files to their production data. |
| `tests/workload/draft.test.ts` | Restoring valid drafts, corrupt and oversized drafts, stale model IDs, duplicate keys and extra fields, inaccessible storage, blank vs zero, bounds and invalid context. |
| `tests/browser/optimizer.mjs` | Chrome at 360, 390, 768 and 1440px. Landing CTA, keyboard focus and correction, add/duplicate/remove, example portfolio current cost $9,448.50, reload, eligible top three, frontier protection, chart labels, Meterline disclosure, real provider price cache sensitivity ($28 to $24.20), already-efficient workload ($5.20 and zero savings), and corrupt-storage recovery. Also checks no horizontal overflow and no console errors. |

M1 reported 52 passing Vitest cases across four unit files, with zero failures. The final production build passed the Chrome workflow at all four widths with zero page or console errors. Final evidence includes desktop and mobile builder and report captures. Owner manual verification, live provider calls, public deployment and deployed Lighthouse remain pending. To regenerate checked source documents after reviewing updated data, run `npm run test -- -u tests/catalog/catalog.test.ts` and review the resulting Markdown diff.

## M2 verification · 2026-12-15

| Command | Result |
|---|---|
| `npm ci` | Installed 223 packages from the lockfile. Registry audit reported zero known vulnerabilities. |
| `npm run lint` and `npm run typecheck` | Both passed. |
| `npm run test` | 99 passed across seven files, including the 52 earlier cases. |
| `npm run build` | Passed, including `/api/intake` and both optimizer routes. |
| `npm run start -- --hostname 127.0.0.1 --port 3000` and `npm run test:browser` | The production server started and both Chromium journeys passed at 360, 390, 768 and 1440 pixels. |

| File | Additional coverage |
|---|---|
| `tests/engine/optimizer.test.ts` | Frozen accepted billing, deliberate rebasing, signed and mutually exclusive placement attribution, independently cheaper cache and batch modes across destinations, composition and waterfall reconciliation, presets, annual trajectory, Meterline separation and strict $50 and $1,000 thresholds. |
| `tests/workload/draft.test.ts`, `tests/catalog/catalog.test.ts` | Earlier drafts, editable original billing, source snapshots, and evidence classification. |
| `tests/intake/validation.test.ts` | Strict multi-workload schema, unknown and inferred values, ambiguous aliases, catalog checks, size and numeric bounds, untrusted input format, merge protection and prompt-document synchronization. |
| `tests/intake/route.test.ts` | Disabled and missing configuration, invalid request, untrusted ingress, quota and budget denial, adapter and database errors, malformed output, reliable usage settlement and timeout retention. The adapter and repository use test doubles. |
| `tests/intake/budget.test.ts` | Actual migrations applied in local PGlite. Exercises reservation accounting, limited concurrent submissions, idempotent settlement, UTC rollover, hourly quotas, service-role RPC permissions and retained holds. |
| `tests/browser/m2.mjs` | Disabled real intake and manual continuation at each width. A controlled response at 390 and 1440px checks editable inferences, mandatory resolution, explicit append and raw-text exclusion from localStorage. All widths check financial displays, proposed controls, fixed baseline, reset, Meterline and playbook. Desktop also checks deliberate rebasing and 20 workloads. |

The same migrations were applied to a disposable PostgreSQL 17.12 instance. Sixteen separate connections competed for a $1 cap at 483,533 microUSD per reservation. Two reserved and fourteen were denied. Eight concurrent duplicate settlements of 125 microUSD recorded one charge, leaving 483,533 outstanding, 125 settled and two accepted requests. The database was local and isolated. Hosted Supabase permissions and concurrency, Vercel ingress, real provider output and usage, and the deployed spend cap still require protected verification.

The four-width run checked horizontal overflow, keyboard focus, form states and unexpected console/page errors. At 1440px, Chromium observed 212 KiB of encoded Next.js JavaScript responses across the sampled journey, including navigation and prefetch. Rendering and adjusting a 20-workload report took 883 ms in that run. These are local observations. Captures in the Codex visualizations folder include landing, intake, controlled review, builder, mobile and desktop results, scenario and playbook. Deployed Lighthouse remains pending.

## M3 verification · 2026-12-15

`npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` passed on Windows. Vitest passed **129 tests across 9 files**, including the 99 earlier cases. The lockfile is unchanged. Registry audit reported zero known vulnerabilities.

| Check | Coverage |
|---|---|
| `npm run test -- tests/reports/service.test.tsx` | Consented input, derived finance, sanitized fields, frozen baseline, unguessable slugs, stale revisions, size and origin guards, four strict conversion boundaries, lead consent, no relay fields, missing reports, truthful email states, retry suppression, metadata and two distinct 1200×630 PNGs. |
| `npm run test -- tests/reports/database.test.ts` | Real SQL in PGlite. Immutable and revoked snapshots, retry conflicts, quota limits, private/public separation, idempotent email settlement, lead deduplication, anonymous and authenticated denial, and service-role execution without direct table access. |
| `pwsh -File tests/reports/postgres-concurrency.ps1` | All four actual migrations applied to a disposable, network-isolated PostgreSQL 17.12 container. Separate connections admitted 20 of 28 publication attempts sharing an IP bucket and 25 of 30 email claims competing across different IPs and recipients. The remaining attempts were denied. |
| Production smoke | `/` and `/api/health` returned HTTP 200. Default `POST /api/reports` returned 503. An invalid report slug returned HTTP 404, including the PNG response. |
| Browser suite | M1/M2 and M3 Chromium journeys passed at 360, 390, 768 and 1440 pixels. M3 confirms explicit publication, generic labels, copy/share fallback, a fresh-browser report, noindex, matching metadata, dynamic PNG and a separate link for a changed scenario with the same baseline. It also checks high and low interest flows, simulated provider acceptance and immutable prior results. `tests/browser/m3.mjs` starts a production-build subprocess and uses the local Postgres fixture. Provider acceptance is simulated. |

Run the browser suite with Chrome and a local production server on port 3000. The M3 browser harness starts its own isolated server on port 3173, overridable with `TOKENYIELD_M3_PORT`. Set `TOKENYIELD_SCREENSHOTS` to a writable artifact directory to enable captures. Tests do not enable provider flags on the ordinary local server.

### Production verification

The production Vercel alias served the M3 manual workflow at 390 and 1440 pixels in fresh Chromium contexts. Checks covered health, AI-disabled manual fallback, example workload calculation, immutable baseline under a scenario change, the gated sharing state, and the absent-report PNG response. There were no unexpected console or page errors. The separate verification branch redirects anonymous traffic to Vercel sign-in. Hosted Supabase, real report email and live Gemini use remain awaiting private configuration and protected tests.

Lighthouse 13.8.0 ran with its mobile defaults against the public alias on code revision `df8ec6a`, three times per route. All JSON and HTML reports were captured in the Codex visualization folder.

| Route | Performance runs | Median performance | Accessibility | Best Practices |
|---|---|---|---|---|
| `/` | 83, 86, 89 | 86 | 100 on all runs | 100 on all runs |
| `/optimize` | 82, 81, 81 | 81 | 100 on all runs | 100 on all runs |

The submission landing URL met the 85 performance target in two of three runs. The builder remained below 85. Deferring intake and offline results, cross-route prefetch, and redundant browser catalog validation reduced initial script work. Builder total blocking time was 1,108 ms on the first deployed M3 sample and 708–827 ms across the final samples. A hosted report audit requires a real published link after the storage gate.

## M3B verification · 2026-12-16

| Check | Observed result |
|---|---|
| Local lint, typecheck, Vitest and build | Passed. Vitest ran 142 cases across ten files, preserving the original 129. New coverage exercises Brevo authentication and message IDs, sender gates, ambiguous delivery, and Gemini request configuration. |
| Local Chromium | Builder, scenario and report suites passed at 360, 390, 768 and 1440 pixels. The report suite uses real local SQL and a controlled email response. |
| Local PostgreSQL | PostgreSQL 17 admitted 20 of 28 concurrent publications from one subject and 25 of 30 concurrent email claims. |
| Hosted Supabase | The linked CLI dry run showed exactly migrations 202612150001–004, and the post-apply history shows all four. Seven tables had RLS enabled and no direct access for anon, authenticated or service role. The six application RPCs were executable only by the service role among those three roles. Eight concurrent reservations against the $1 cap admitted two; unresolved holds blocked another; both zero settlements were repeatable. A rolled-back hosted transaction tested immutable snapshots, replay, intent, per-IP quotas, the daily email claim quota and idempotent settlement. |
| Provider probes | Gemini's original transport contract returned HTTP 400 and retained the reservation. Simpler contracts reached HTTP 200 and settled known usage, but the server rejected invalid outcome or provenance fields. The first request after tightening the prompt returned provider HTTP 503 and retained its reservation. The protected hosted browser subsequently reached review with real inferred and missing fields. Supabase settled 1,937 microUSD at paid-equivalent rates. |
| Protected Preview | An anonymous request redirected to Vercel sign-in. Browser requests with arbitrary, platform-named and conflicting forwarding headers resolved to the same trusted client identity. Intake rejected missing and length-exceeding input with 400; a controlled budget hold produced 429 `budget_exhausted`. Invalid publication and lead consent returned 400. The test hold settled at zero and the ambiguous provider hold remained. The browser's sanitized report showed $36.85 monthly and $442.20 annual savings, canonical social metadata and a real 1200×630 OG image. Preview-only diagnostics were removed in a follow-up commit. |
| Brevo delivery | The protected route submitted one approved email after the report URL and values were verified. The provider returned 201 and confirmed delivery at 06:17:32 IST. Mohit separately approved one Production send. The Production route rejected a valid interest request with consent set to false, accepted the approved report request, and returned its previously verified public URL. Brevo confirmed delivery for the Production message ID at 06:26:27 IST. Quota and duplicate claims were verified separately without extra emails. |
| Production browser | Fresh Chrome opened the synthetic snapshot without login. Production published a second snapshot, rejected supplied financial totals, and replayed the original slug with the same idempotency key. Consented price-drop interest returned 200. A second fresh session received one real Gemini workload, reviewed the blank output, and kept the $40.00 baseline when adjusting token volume. A browser-only failure fixture verified fallback preserved the local draft. Health returned 200, OG produced a 1200×630 PNG, and there were no unexpected console errors. |

Lighthouse 13.8.0 ran three deployed mobile samples per route against revision `9442db8`. Scores below list Performance / Accessibility / Best Practices. Builder median total blocking time improved to 348 ms, with the third run at 716 ms. Layout shift measured 0 in all six runs.

| Route | Run 1 | Run 2 | Run 3 | Median |
|---|---:|---:|---:|---:|
| Landing | 94 / 100 / 100 | 90 / 100 / 100 | 87 / 100 / 100 | 90 / 100 / 100 |
| Workload builder | 93 / 100 / 100 | 92 / 100 / 100 | 82 / 100 / 100 | 92 / 100 / 100 |

The final repeat used the fully enabled Production deployment of the same application revision, with Chromium workflows finished before the audits. The builder’s performance was 92 in every final run. Complete HTML and JSON reports are in the Codex visualizations folder.

| Route | Run 1 | Run 2 | Run 3 | Median |
|---|---:|---:|---:|---:|
| Landing | 94 / 100 / 100 | 89 / 100 / 100 | 92 / 100 / 100 | 92 / 100 / 100 |
| Workload builder | 92 / 100 / 100 | 92 / 100 / 100 | 92 / 100 / 100 | 92 / 100 / 100 |
| Synthetic shared report | 89 / 100 / 100 | 95 / 100 / 100 | 86 / 100 / 100 | 89 / 100 / 100 |

## M4 verification · 2026-12-16

The application passed `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run test:browser` and `git diff --check`. The 142 existing tests passed alongside 11 M4 cases, for 153 cases in 14 Vitest files. Hosted CI passed for [application revision `10d7a4d`](https://github.com/hitmos81007/TokenYield/actions/runs/49698679601).

| File | Coverage added |
|---|---|
| `tests/workload/usage-csv.test.ts` | Flattened OpenAI completion columns, UTF-8 BOM, quoted fields, exact duplicate handling, unmapped models, incompatible modalities, limits and parity with manual entry. |
| `tests/catalog/explorer.test.ts` | Provider and task filters, distinct DeepSeek first-party coverage, both sides of the Astra input threshold, documented Luna long-context rates, context rejection and draft transfer. |
| `tests/reports/print-view.test.ts` | Selected scenario totals, exact Decimal attribution, hypothetical Meterline figures, generic names and roadmap. |
| `tests/analytics.test.ts` | Rejects unrecognized events and cohorts, discards unknown private fields and bounds aggregate counts. |
| `tests/browser/m4.mjs` | Four responsive widths, file import, no AI request during import, private export parity, model comparison and draft handoff. Chromium produces one- and three-workload PDF verification files when screenshots are enabled. |

`npm run test:browser` ran all four browser suites at 360, 390, 768 and 1440 pixels against the production build. The M4 suite also passed at all four widths on Production. The protected explorer showed **$54,401.20** for the synthetic Luna long-context test and continued to redirect anonymous traffic to Vercel Authentication. Chromium produced an A4 one-page report for one workload and a two-page report for three workloads. Both included the comparison, attribution, evidence and implementation roadmap. The pages were rendered and visually reviewed.

A supplemental Production browser check downloaded the template, excluded a duplicate, resolved an unknown endpoint, appended a workload and then replaced the draft. It verified controlled intake failure, private draft preservation, the disabled publication button before consent and device-local counts. Production returned HTTP 200 for health, the original public report and its 1200×630 PNG. The historical report retained catalog `usd-2026-12-15.2` and $36.85 in monthly public-rate savings. M4 made no real Gemini or Brevo calls.

The initial three deployed Lighthouse runs on `2b23266` produced the Performance scores below. Every run scored 100 for Accessibility and Best Practices. Long main-thread tasks accounted for most of the builder and explorer regression. In the first run, total blocking time was 911 ms on the builder and 1,308 ms on the explorer. The explorer initially rendered all 19 endpoint cards.

| Route | Initial M4 Performance runs | Median |
|---|---|---:|
| Landing | 90, 82, 90 | 90 |
| Builder | 79, 81, 80 | 80 |
| Model explorer | 75, 75, 84 | 75 |
| Shared report | 80, 94, 88 | 88 |

The follow-up renders six endpoint cards initially, searches the complete catalog, and loads the task evidence and simulator modules when requested. The builder avoids validating an untouched blank form and mounts its advanced fields on demand, including when an advanced validation error needs to be displayed.

The first optimization, deployed as `d3a8b7a`, kept Accessibility and Best Practices at 100. The Performance results were:

| Route | Intermediate M4 Performance runs | Median |
|---|---|---:|
| Landing | 91, 90, 92 | 91 |
| Builder | 86, 85, 83 | 85 |
| Model explorer | 86, 82, 81 | 82 |
| Shared report | 88, 79, 89 | 88 |

The second optimization supplies the validated catalog from the server and keeps endpoint metadata, filters and labels independent of the calculation and schema-validation bundle. Model selection and draft transfer still use the same engine.

Deployed mobile Lighthouse 13.8.0 then measured `10d7a4d` from the Windows workstation. Every sample scored 100 for Accessibility and Best Practices. The builder had one sample. The other rows report the median of all three runs.

| Route | Windows Performance runs | Reported score |
|---|---|---:|
| Landing | 83, 95, 82 | 83 |
| Builder | 85 | 85 |
| Model explorer | 88, 87, 80 | 87 |
| Shared report | 79, 89, 76 | 79 |

The landing and shared-report medians fell below 85 in the final Windows run. Measured report transfer was nearly constant, while total blocking time varied from 408 to 1,064 ms. The Chrome browser workflow passed against the public routes at all four widths on this release.

An independent GitHub-hosted Ubuntu 24.04 runner then audited the same public deployment with Lighthouse 13.8.0 default mobile emulation and Chrome 158. All 12 samples met the minimums of 85 Performance, 90 Accessibility and 90 Best Practices. Accessibility and Best Practices each scored 100 in every sample. [Independent run and raw score logs](https://github.com/hitmos81007/TokenYield/actions/runs/49699698415/job/153093720592)

| Route | Independent Performance runs | Median |
|---|---|---:|
| Landing | 90, 96, 96 | 96 |
| Builder | 94, 94, 94 | 94 |
| Model explorer | 95, 100, 99 | 99 |
| Shared report | 99, 99, 99 | 99 |

These are synthetic mobile lab measurements against Production. The runs from both hosts are recorded to show the measurement variability. The audit workflow lives on `codex/m4-mobile-audit`.

## M4C verification · 2026-12-16

The local production build, lint, strict type checking and Vitest passed. All 153 earlier tests passed, plus 15 M4C cases, for **168 cases across 18 files**. `npm audit --omit=dev` reported zero advisories in the installed production dependency set at the time of the check.

| Test | Coverage |
|---|---|
| `tests/catalog/uncertainty.test.ts` | Exact threshold and input limits, independently checked Standard and Batch outcomes, ranges, report ledger and optional snapshot fields. |
| `tests/intake/comparison.test.ts` | Consent and pair validation, budget and gateway failure paths, combined reservation before both requests, partial failure and unknown holds, billable reasoning and plain-text output. |
| `tests/reports/extensions-database.test.ts` | Additive migrations, two shared request slots, ambiguous holds, confirmed subscription, immutable replacement reports, deduplication, opt-out, restricted grants and aggregate allowlist. |
| `tests/reports/price-alerts.test.ts` | Explicit opt-in, signed tokens, notification template, duplicate suppression, $1 criterion, uncertain delivery and operator authentication. |
| `tests/workload/usage-csv.test.ts` | Documented OpenAI header detection, generic fallback and existing CSV guard regressions. |
| `tests/browser/m4c.mjs` | On a second origin, script-loaded iframe matches the $40 manual estimate. Chrome checks app frame denial, iframe isolation, focus, embed documentation, opt-out UX, visible repricing ranges and unsupported model comparisons at 360, 390, 768 and 1440 pixels. |

The local prior browser suites also passed all four widths. Hosted Supabase applied migration `202612160001`. The service role can execute intended RPCs, with direct subscription reads denied. Anonymous comparison and authenticated-user aggregate access were denied. Protected Preview remained anonymous HTTP 302. Scoped requests verified consent, duplicate confirmation suppression, signed confirmation, unsubscribe, empty-worker handling, and a synthetic analytics event visible only to an authorized operator. The authorized Gmail already had two shared email claims for the UTC day. The test sent no email to that inbox and did not alter its quota.

A separate hosted transaction verified the new report link, original snapshot equality, one notification claim per subscription/version, and the pre-dispatch unsubscribe gate. It also confirmed that the 841,933-microUSD comparison reservation was rejected by the shared ledger. The transaction rolled back. Neither the existing hold nor email allowances were reset. Production health, operator-only metrics and the original report’s 1200×630 social image passed read-only checks.

The first independent M4C Lighthouse 13.8.0 mobile run measured revision `6bd8b9a` from GitHub’s hosted Ubuntu runner. All Accessibility and Best Practices samples scored 100. The first landing measurement scored 84 Performance alongside the highest observed total blocking time in that set, 480 ms. The subsequent landing samples scored 96. [Raw scores](https://github.com/hitmos81007/TokenYield/actions/runs/49708990070/job/153124561161)

| Route | Performance samples | Median |
|---|---|---:|
| Landing | 84, 96, 96 | 96 |
| Builder | 95, 94, 95 | 95 |
| Model explorer | 100, 100, 100 | 100 |
| Shared report | 100, 100, 97 | 100 |
| Widget | 94, 94, 94 | 94 |
| Embed documentation | 98, 99, 98 | 98 |

After the widget hydration fix, the Production Chromium suite passed at 360, 390, 768, and 1440 pixels. The real independent-page widget had no console errors and reproduced the manual $40.00 estimate. The three new Production screenshots matched the checked-in captures byte for byte.

The final application revision `ed27fde` passed all 18 independent mobile Lighthouse samples. The Windows workstation ran one additional sample per route. Accessibility and Best Practices were both 100 in every sample on both hosts. The Windows builder score fell below 85 with 669 ms of total blocking time, while all three independent builder samples passed. [Final independent audit](https://github.com/hitmos81007/TokenYield/actions/runs/49708990070/job/153127221665)

| Route | Independent Performance | Median | Windows Performance |
|---|---|---:|---:|
| Landing | 92, 96, 96 | 96 | 86 |
| Builder | 95, 95, 94 | 95 | 83 |
| Model explorer | 100, 100, 100 | 100 | 89 |
| Shared report | 100, 100, 100 | 100 | 87 |
| Widget | 94, 94, 94 | 94 | 86 |
| Embed documentation | 98, 98, 98 | 98 | 91 |

## M4D verification · 2026-12-16

Local lint, type checking, all 168 Vitest cases across 18 files, and the Next.js production build passed with the M4C application code. Protected Preview returned anonymous HTTP 302. Authenticated access showed alert enrollment available for verification, the comparison disabled and unauthenticated operator metrics denied.

Both authorized Gemini model metadata requests returned HTTP 200 and advertised `generateContent`. Hosted Supabase reported a 1,000,000-microUSD cap with 483,533 reserved, 4,126 settled and one ambiguous hold. The 512,341 available was below the 841,933 paired reservation. No inference call was made. The authorized inbox had two recipient claims out of two and three global claims out of 25 at the preflight. No quota reset or manual release was performed.

The owner authorized a different inbox with zero recipient claims. The protected test used a synthetic subscription, verified the original report (HTTP 200), rejected missing consent (HTTP 400), and accepted a signed confirmation (HTTP 200). The fixture used the signed confirmation directly to keep the real send to one notification. The approved-version worker repriced estimated monthly savings from $1,047.6038 to $1,052.6038, and the updated report returned HTTP 200. A second worker run accepted zero notifications and signed unsubscribe returned HTTP 200. Brevo's event API recorded delivery of the single notification.

## Technical scope freeze · 2026-12-16

Lint, strict type checking, all 168 tests in 18 files, and the production build passed on the approved application revision. The Production widget served catalog `usd-2026-12-16.2`, and health, publication, report email availability, alert enrollment and the historical public report passed smoke checks. Provider pricing provenance remains recorded in [PRICING_SOURCES.md](PRICING_SOURCES.md).

At 03:55 UTC on 2026-12-16 the UTC day had yet to roll over. The hosted ledger had 512,341 microUSD available under the 1,000,000-microUSD cap with one ambiguous reservation held. Both exact Gemini Flash-Lite metadata reads returned HTTP 200 and advertised `generateContent`. The authorized pair needs 841,933 microUSD. No inference ran and Production model comparison remains disabled. A billing-status check is required before any future inference.

Mohit explicitly approved the deployed catalog `usd-2026-12-16.2`. GitHub Actions stored the operator credential as an encrypted repository secret and pinned that version in `TOKENYIELD_APPROVED_CATALOG`. The read-only preflight showed an empty eligible batch, and anonymous operator access returned HTTP 404. The manually dispatched job processed the approved Production catalog with zero evaluations, sends, failures or deferred subscriptions. This verified the same job that runs on the daily schedule. The timer itself has yet to fire since activation. [Workflow evidence](https://github.com/hitmos81007/TokenYield/actions/runs/49714393745)

## Intake incident · 2026-12-18

The two supplied descriptions (270 and 1,528 characters, preserving the longer case's CRLF line endings) both returned HTTP 502 `invalid_output` with `extraction_schema` on protected Preview at the original output limit. The adapter had already accepted the provider envelope, STOP finish reason and candidate JSON. No HTTP 200 reached the browser in either reproduction. A second protected diagnostic for the three-workload input identified the `quality` and `modelId` cross-field rules. The exact original Production response bodies were unavailable. The explanation is based on protected reproductions.

Gemini's unbilled token counter measured synthetic responses with one, three and five workloads. Compact JSON used 303, 893 and 1,483 tokens; formatted JSON used 637, 1,869 and 3,101. The corrected prompt requests compact output and clarifies quality provenance and the exact internal model identifier. The separate five-workload headroom change raises the output limit to 4,096 and reserves 488,653 microUSD before each provider call. The shared daily cap, request limits and ambiguous-reservation handling are unchanged.

Local tests cover one, three and five accepted workloads, provider-envelope failures, malformed JSON, non-STOP reasons, invalid schema, and diagnostics that omit raw values. The Chrome M2 suite passed at 360, 390, 768 and 1440 pixels, including HTTP 200 with invalid client-side schema, manual draft preservation, and clearing stale errors on edit. All 180 unit tests passed. The first fixed-Preview attempt returned HTTP 429 `rate_limit` before Gemini. After the normal hourly reset, both exact inputs returned HTTP 200 with one and three valid workloads, expected models, and expected quality provenance.

On 2026-12-20 the owner reconfirmed billing-disabled status. Gemini metadata returned HTTP 200 for the exact intake endpoint. The shared ledger had 986,957 microUSD available before testing and the hosted hourly counters were checked separately. Both descriptions again reached the review UI in protected Preview. The three-workload review showed OpenAI Sol, Anthropic Opus and Gemini Flash-Lite with capable, frontier and economy respectively. Existing limits and reservations were retained.

The two Preview calls added 6,290 microUSD of settled paid-equivalent usage and left no outstanding reservation for that day. [PR #1](https://github.com/hitmos81007/TokenYield/pull/1) merged after hosted CI passed. Vercel reported application revision `a5c8316` ready. Production smoke checks returned HTTP 200 for health, the builder and the historical report, preserved the historical social image at 1200 × 630, confirmed report and alert enrollment availability, and rejected a blank intake with HTTP 400 before any Gemini call. Anonymous access to Preview returned HTTP 302.

## Intake quota configuration · 2026-12-20

All 185 tests passed across 18 files, with lint, type checking, and a production build passing locally. The isolated PostgreSQL test admitted the first 30 requests for one subject and rejected the 31st. It admitted the first 100 requests globally and rejected the 101st under the $1 cap. The existing spend-bound tests still passed. Transport fixtures verified a distinct Gemini quota fallback with an HTTP retry header, a structured retry delay, and no supplied delay. The provider was contacted once in each controlled case, with unknown usage retaining its reservation.

Vercel accepted the two protected Preview settings. Preview revision `20ce3ae` reached the live editable review on one synthetic Sol workload with the shared ledger capped at 1,000,000 microUSD. Live provider quotas were not deliberately exhausted.

## Results workspace · 2026-12-20

Local lint, type checking, production build and all 185 Vitest tests across 18 files passed. All six Chrome browser suites passed at 360, 390, 768 and 1440px against the production build. Coverage includes manual and fixture-based AI intake, CSV import, local draft recovery, threshold messaging, sanitized sharing and metadata backed by an isolated database, simulated email acceptance, widget isolation, and print parity.

`tests/browser/workspace.mjs` uses the student's supplied workload quantities as a controlled structured fixture. The standard-price baseline is $42.26 per month, or $9,490.76 after appending three labelled examples. The test verifies six private print rows, a fixed baseline under a conservative scenario, keyboard tab navigation, no horizontal overflow, detail disclosure and preserved manual validation text. The simulated browser recognition API verifies cancel, permission denial, stop, editable review and submission only after the separate extraction action. Physical microphone transcription and live model answer comparison were outside this verification. No live Gemini inference or email was initiated by these browser tests.

[Workspace audit and accessibility notes](docs/RESULTS_WORKSPACE.md) · [Workspace screenshots](README.md#private-results-workspace)

Protected Preview revision `99363b1` returned HTTP 302 to anonymous users. In signed-in Chrome the bundled example retained its $9,448.50 monthly baseline under a preset change and showed manual validation for the unsupported model pair. [PR #3](https://github.com/hitmos81007/TokenYield/pull/3) passed hosted CI and merged. Vercel served application revision `cf809c3` as Production, and its [main-branch CI](https://github.com/hitmos81007/TokenYield/actions/runs/50621851169) passed.

Production Chrome passed at all four widths. Checks covered keyboard focus and tab selection, closed workload details, no horizontal overflow across all six views, fixed scenario baseline, manual comparison fallback, three-row print, the model explorer, and an existing public report with a PNG preview. Health returned HTTP 200 and blank intake returned HTTP 400 before provider use. The live comparison availability endpoint returned `enabled: false`.

Windows Lighthouse 13.8.0 mobile samples, in Performance / Accessibility / Best Practices order, were 91 / 100 / 100 for landing, 83 / 100 / 100 for builder, 91 / 100 / 100 for the model explorer and 82 / 100 / 100 for the public report. Builder and report fell below 85 in these samples, with 708 ms and 701 ms of total blocking time respectively. Their root document responses took 40 ms and 50 ms.

The [independent Ubuntu audit](https://github.com/hitmos81007/TokenYield/actions/runs/49708990070/attempts/2) ran Lighthouse 13.8.0 against the same Production release. All 18 samples met the assignment thresholds. Accessibility and Best Practices were 100 in every run. Performance readings and medians were:

| Route | Performance readings | Median |
| --- | --- | --- |
| Landing | 92, 96, 96 | 96 |
| Builder | 95, 95, 94 | 95 |
| Model explorer | 100, 100, 100 | 100 |
| Shared report | 100, 100, 100 | 100 |
| Widget | 94, 94, 94 | 94 |
| Embed docs | 98, 98, 98 | 98 |

## Voice and comparison reliability · 2026-12-20

The owner reported allowing Chrome's microphone prompt on Windows. Production served top-level `/optimize` with framing denied and no microphone-denying response header. The original generic message did not retain the Web Speech error code. On the instrumented Preview, the owner reproduced `network` from Chrome's speech service after granting microphone access. That observation identifies the browser dictation failure class. It does not identify the underlying network or speech-service outage.

In local Chrome, the synthetic media device drove the real AudioWorklet and generated PCM WAV. The browser test checked discard before upload, the separate Groq consent action, editable transcript and zero Gemini requests until separate intake submission. The Groq response was a controlled browser fixture. Automated transport tests checked byte and duration boundaries, consent, unknown charges, shared budget and provider quota errors. PGlite applied the new migration, enforced the three-per-client and 25-global limits, and denied anonymous reservation. No physical microphone or live Groq response is established by these checks.

The locally configured Gemini key returned HTTP 200 metadata for `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`, both with `generateContent`, 1,048,576 input tokens and 65,536 output tokens. The read-only hosted ledger returned a $1 cap, 29,215 microUSD settled, zero outstanding and eight requests, leaving 970,785 microUSD at the time of the check. The pair requires 841,933 microUSD. Only the 3.5 endpoint is in the deployed report catalog. Live comparison remains off and no Gemini inference was triggered.

Local lint, type checking, the production build and 192 tests across 19 files passed. The six existing browser suites passed at 360, 390, 768 and 1440px. The new synthetic microphone workflow passed at 390px. [Draft PR #4](https://github.com/hitmos81007/TokenYield/pull/4) passed hosted CI and Vercel built revision `e9c13b6` as a protected Preview. Unauthenticated requests returned HTTP 302.

The linked Supabase migration dry run listed only `202612200001`. The migration applied successfully. Hosted checks confirmed row-level security, service-role execution, no anonymous execution, and no service-role direct reads for the new rate table. Production application flags remained off.

Revision `2f8b429` passed [hosted CI](https://github.com/hitmos81007/TokenYield/actions/runs/50626876125), local lint and type checking, all 193 tests across 19 test files, the production build and all seven browser suites. The new transcription suite uses Chrome's synthetic microphone. On protected Preview the status endpoint reported enabled. Missing consent and malformed WAV returned 400, while a cross-origin request returned 403. These checks occurred before any Groq request.

The first screenshot showed Chrome's own transcript, which explained why the linked ledger had no transcription claim. The owner then completed the separate Groq flow using a physical microphone and showed the **Review Groq transcript** screen. Hosted Supabase independently confirmed one successful transcription claim, 334 microUSD settled at the conservative bound and zero held reservations. The transcript remains editable because speech recognition can mishear model names or quantities. The test did not submit the transcript to Gemini.

## M7 catalog candidate

The new Gemini 3.1 Flash-Lite tariff covers text Standard at $0.25 / $1.50 per million input/output tokens and Batch at $0.125 / $0.75. A fixed fixture independently checks $33.850 current spend, $27.625 optimized spend and $6.225 savings on a workload whose exact recommendation is 3.1 Flash-Lite from 3.5 Flash-Lite. Its routine classification tier is an explicit judgment, and caching remains unmodeled. The two Groq GPT-OSS endpoints have exact text tariffs and context tests and no replacement tier.

The focused catalog and comparison suites passed 16 tests. All seven browser suites passed with the catalog build, with simulated media and provider responses where applicable. [PR #5](https://github.com/hitmos81007/TokenYield/pull/5) merged as `9e1fea0` with [green main CI](https://github.com/hitmos81007/TokenYield/actions/runs/50631249801). Production browser smoke verified the new catalog, both Groq endpoints in Model Explorer, transcription availability and a historical public report. The owner approved the exact catalog and the GitHub schedule pin was set to `usd-2026-12-20.1`. No notification job was manually dispatched.

The owner’s protected Preview screenshot showed a $33.85 retained estimate. Production browser reproduction confirmed that `Good enough is fine` or an unchecked `All requests are routine` keeps the current model. With classification, economy quality and confirmed routine traffic, the same workload showed $27.63 optimized and the exact 3.5 → 3.1 pair. This check did not run either model. Production retained manual answer comparison.

## Final exact-pair verification gate

On 2026-12-20 the owner reconfirmed Free tier and disabled billing for the dedicated Gemini project. Exact-ID metadata lookups for Gemini 3.5 Flash-Lite and Gemini 3.1 Flash-Lite returned HTTP 200 and advertised text generation. The signed-in protected Preview displayed the exact 3.5 → 3.1 pair and its explicit provider consent control.

The shared ledger showed 964,650 microUSD available against the pair's 841,933 microUSD bound. Fourteen shared requests and zero comparison claims were recorded for the UTC day. Peak usage in the active application IP window was five. The application allows up to 100 shared requests daily, 30 per client hourly and three comparison pairs daily, with one pair per client daily. The owner could not confirm available quota on both text models in the configured project. An AI Studio dashboard for a different key showed both text-model limits and was excluded as evidence. [Google rate limits](https://aistudio.google.com/docs/rate-limits)

No inference request was sent. No paired reservation or settlement was recorded. Production comparison stayed disabled and manual comparison remained available. Reopening the live gate requires confirming remaining quota on both exact text endpoints in the configured project.

Lint, strict type checking, all 197 tests across 19 files and the production build passed. Controlled Chrome tests covered provider quota messaging, partial response display, renewed consent, no automatic retries and manual answer entry. Production read-only smoke returned HTTP 200 for health, comparison availability, transcription availability, the builder, model explorer and a historical public report. Transcription reported enabled. Comparison reported disabled. [Application CI](https://github.com/hitmos81007/TokenYield/actions/runs/50631570162)
