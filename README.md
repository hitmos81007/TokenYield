# TokenYield

TokenYield helps engineers and founders estimate LLM API bills and compare model changes, routing, caching and batch pricing against the quality each workload needs. Configure several workloads, then inspect a private report with the rates, evidence and arithmetic behind each recommendation. This Credex assignment features the fictional company Meterline.

## Quick start

Use Node.js 24.19.0 and npm 11.17.0. From the project root, run:

```sh
npm ci
npm run dev
```

Open [the landing page](http://localhost:3000) or [the workload builder](http://localhost:3000/optimize). Select **Load example** to start with three labelled synthetic workloads whose estimates use the same catalog as real drafts. In another terminal, run `npm run lint`, `npm run typecheck` and `npm run test`. Run `npm run build`, then `npm run start` to check the production build. With Chrome installed and the app running, run `npm run test:browser` to replay the verification workflow.

Manual analysis and the scenario lab need no account, API credentials, or environment file. Drafts stay in browser storage and results stay private until you publish a sanitized snapshot. The deployed description assistant extracts editable workload fields with Gemini and runs behind a PostgreSQL-backed $1 daily reservation limit. It starts disabled in local installations. Read [the intake configuration](docs/INTAKE_OPERATIONS.md) before changing its deployment flags.

The [public deployment](https://credex-swart.vercel.app) runs on Vercel and uses Supabase for reports and consented leads and Brevo for transactional email. View a [synthetic shared report](https://credex-swart.vercel.app/r/p3gI4cVG1HX7On32e-8w7JT_) to see the fixed snapshot and its assumptions. The final submission assets and demo video remain open. [Deployment runbook](docs/DEPLOYMENT.md)

## Workload tools

- In **Import CSV**, review one month of OpenAI text activity or download the TokenYield template. Confirm the mapping, endpoint and workload assumptions before adding or replacing a draft.
- In the [model pricing explorer](https://credex-swart.vercel.app/models), compare up to three endpoints at the same volumes, inspect task evidence and open a selected model in the builder.
- In a private result, use **Print or save PDF**. The print view shows the selected scenario, its reconciliation and an implementation roadmap without publishing a link or asking for an email.
- Use [Embed calculator](https://credex-swart.vercel.app/embed) to preview or copy an isolated Standard-cost widget for a site or article.
- For affected OpenAI workloads, the report and model explorer disclose the documented long-context price range. See [bonus operations](docs/BONUS_OPERATIONS.md) for the live comparison, opt-in price-alert and aggregate metrics gates.

The [M4 audit](docs/M4_AUDIT.md) records input limits, official sources and the OpenAI tariff discrepancy.

## Production screenshots

The data in these screenshots is synthetic. The displayed estimates come from the deployed engine.

![Desktop model explorer comparing two model endpoints on the same traffic](docs/screenshots/model-explorer-desktop.png)

| Mobile CSV review | Mobile scenario report |
|---|---|
| ![CSV upload and review on a mobile viewport](docs/screenshots/csv-review-mobile.png) | ![Private scenario results with print and sharing controls](docs/screenshots/scenario-report-mobile.png) |

The M4C captures use synthetic inputs. [Embed documentation](docs/screenshots/m4c-embed-desktop.png) · [Calculator on an independent mobile page](docs/screenshots/m4c-widget-mobile.png) · [Long-context pricing range](docs/screenshots/m4c-pricing-mobile.png)

## Decisions

1. **One Next.js application.** Routes, rendering and the health endpoint share a build. Pure domain code stays independent so cost calculations remain easy to test.
2. **Exact decimal prices.** The baseline takes rate strings and uses decimal.js. This adds one dependency and avoids binary floating-point drift with fractional token rates.
3. **A pinned pricing snapshot.** Official rates and case-by-case limits make reports reproducible. Refresh the snapshot when tariffs or model availability change.
4. **Local Inter and native controls.** Inter ships with the app, and section links and FAQ disclosure work with browser-native keyboard behavior. This keeps the first page independent of remote fonts and custom widget state.
5. **Explicit routing and evidence limits.** A candidate that only has evidence for routine traffic can serve the routed slice. The remainder uses the current model if it meets the quality floor. All savings trace to a disjoint traffic plan.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries, the [methodology](docs/METHODOLOGY.md) for the math, [PRICING_SOURCES.md](PRICING_SOURCES.md) and [MODEL_TIERS.md](MODEL_TIERS.md) for evidence, and [TESTS.md](TESTS.md) for verification.
