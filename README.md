# TokenYield

TokenYield is an LLM cost optimizer in development for engineers and founders who need to understand API spending and compare cost-saving changes against the quality each workload requires. This Credex assignment for the fictional Meterline currently includes a responsive foundation landing page, a health endpoint, and the first tested baseline cost calculation.

## Quick start

Use Node.js 24.19.0 and npm 11.17.0. From the project root, run:

```sh
npm ci
npm run dev
```

Open [the landing page](http://localhost:3000) and [the health endpoint](http://localhost:3000/api/health). In another terminal, run `npm run lint`, `npm run typecheck` and `npm run test`. Run `npm run build`, then `npm run start` for a production-mode check.

M0 needs no environment file. [.env.example](.env.example) lists future deployment URL, database, intake, rate-limiting and email settings. Put future secrets in `.env.local` for local development or in encrypted hosting configuration.

For deployment, import the confirmed repository into an eligible Next.js host, use Node 24 and the committed npm lockfile, and run `npm run build`. Verify the landing and health route on the public HTTPS URL. Hosting feasibility and account checks are tracked in the [provider matrix](docs/PROVIDER_MATRIX.md). The live URL, final screenshots and demo video are pending.

## Decisions

1. **One Next.js application.** Routes, rendering and the health endpoint share a build. Pure domain code stays independent so cost calculations remain easy to test.
2. **Exact decimal prices.** The baseline takes rate strings and uses decimal.js. This adds one dependency and avoids binary floating-point drift with fractional token rates.
3. **A labelled design preview.** The landing can explain how a future report will work without displaying financial figures before verified pricing and real calculations exist.
4. **Local Inter and native controls.** Inter ships with the app, and section links and FAQ disclosure work with browser-native keyboard behavior. This keeps the first page independent of remote fonts and custom widget state.
5. **Capability checks at their integration boundary.** M0 requires no provider account. Later server adapters will validate only the configuration they need, before using it. This preserves local development and lets manual analysis stay available when external services fail.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries, [TESTS.md](TESTS.md) for commands and evidence, and [BUILD_STATUS.md](docs/BUILD_STATUS.md) for milestone and review status.
