# TokenYield

TokenYield helps engineers and founders estimate LLM API bills and compare model changes, routing, caching and batch pricing against the quality each workload needs. Configure several workloads, then inspect a private report with the rates, evidence and arithmetic behind each recommendation. This Credex assignment features the fictional company Meterline.

## Quick start

Use Node.js 24.19.0 and npm 11.17.0. From the project root, run:

```sh
npm ci
npm run dev
```

Open [the landing page](http://localhost:3000) or [the workload builder](http://localhost:3000/optimize). Select **Load example** to start with three labelled synthetic workloads whose estimates use the same catalog as real drafts. In another terminal, run `npm run lint`, `npm run typecheck` and `npm run test`. Run `npm run build`, then `npm run start` to check the production build. With Chrome installed and the app running, run `npm run test:browser` to replay the verification workflow.

Manual analysis and the scenario lab need no account, API credentials, or environment file. Drafts stay in browser storage and confirmed reports are private to the tab that calculates them. The description assistant supports editable extraction review, with live Gemini access disabled until provider, ingress, and budget checks pass. Read [the intake configuration](docs/INTAKE_OPERATIONS.md) before changing its deployment flags.

The [manual deployment](https://credex-swart.vercel.app) is hosted on Vercel. TokenYield includes an explicit share preview, immutable report links, dynamic social cards, optional interest capture, and a gated Brevo transactional email adapter. The deployment runbook covers storage, ingress, provider configuration, and the live acceptance checks. Final submission screenshots and the demo video remain open. [Deployment runbook](docs/DEPLOYMENT.md)

## Decisions

1. **One Next.js application.** Routes, rendering and the health endpoint share a build. Pure domain code stays independent so cost calculations remain easy to test.
2. **Exact decimal prices.** The baseline takes rate strings and uses decimal.js. This adds one dependency and avoids binary floating-point drift with fractional token rates.
3. **A pinned pricing snapshot.** Official rates and case-by-case limits make reports reproducible. Refresh the snapshot when tariffs or model availability change.
4. **Local Inter and native controls.** Inter ships with the app, and section links and FAQ disclosure work with browser-native keyboard behavior. This keeps the first page independent of remote fonts and custom widget state.
5. **Explicit routing and evidence limits.** A candidate that only has evidence for routine traffic can serve the routed slice. The remainder uses the current model if it meets the quality floor. All savings trace to a disjoint traffic plan.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries, the [methodology](docs/METHODOLOGY.md) for the math, [PRICING_SOURCES.md](PRICING_SOURCES.md) and [MODEL_TIERS.md](MODEL_TIERS.md) for evidence, and [TESTS.md](TESTS.md) for verification.
