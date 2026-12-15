# TokenYield architecture

## Implemented in M0

```mermaid
flowchart LR
    Browser --> Landing["GET / • server-rendered landing"]
    Browser --> Health["GET /api/health"]
    Tests["Vitest"] --> Baseline["Pure monthly baseline"]
    Baseline --> Schema["Zod workload and rate validation"]
    Baseline --> Decimal["decimal.js arithmetic"]
```

- `src/app/` defines Next.js App Router pages, root layout, global styles and the health route. The landing displays a report blueprint without calculating or displaying a bill.
- `src/components/` contains original reusable presentation components. FAQ uses native disclosure.
- `src/domain/workload/` validates the unoptimized baseline input. `src/domain/engine/` computes the monthly total deterministically.
- `tests/` exercises that contract with synthetic prices. Docs and the GitHub workflow live outside application code.

Next.js lets one repository serve static public content and later implement server handlers. React components compose the layout, and strict TypeScript and Zod cover compile-time and runtime input checks respectively. Tailwind v4 provides the styling foundation alongside semantic CSS and shared tokens. decimal.js preserves exact supported rates and products before presentation rounds them.

`GET /api/health` acknowledges the application process with `{"status":"ok"}` and `Cache-Control: no-store`. It does not inspect configuration or external services. No environment settings or secrets are read in M0. Feature-gated server validation and server-only adapters enter with the first real integration.

## Planned architecture

```mermaid
flowchart LR
    Words["Plain-English description"] --> Guard["Server validation + IP limit + budget reservation"]
    Guard --> LLM["Bounded structured intake"]
    LLM --> Review["Validate, label inferred values, review"]
    Review --> Manual["Editable manual draft"]
    Guard -->|Unavailable| Manual
    LLM -->|Failed or invalid| Manual
    Catalog["Versioned rates and task evidence"] --> Engine["Shared deterministic engine"]
    Manual --> Engine
    Engine --> Preview["Results and scenarios"]
    Preview --> Publish["Consent, server recompute, sanitize"]
    Publish --> Store["Immutable public snapshot"]
    Store --> Share["Public report and social preview"]
    Share --> Lead["Optional private lead and email"]
```

Create dedicated directories when their modules ship. `src/domain/pricing/` will hold versioned rates, `src/domain/quality/` evidence and eligibility, `src/domain/intake/` the structured response schema, and `src/server/` provider adapters, persistence, private configuration and abuse control. Keep those boundaries free of empty scaffold files until they have behavior.

The manual draft remains editable after a review or provider failure. Every bar, contribution in the waterfall, cost composition, model comparison, scenario preset and implementation priority derives from the same typed result. Server publication recalculates from validated inputs and stores only a sanitized, immutable snapshot. Lead data remains private. Read the [TRD](docs/specs/02_TRD.md) and [backend schema](docs/specs/05_Backend_Schema.md) for detailed contracts.

### Cost and latency bounds

Planned intake limits include bounded bytes and output, a timeout, one structured call after an atomic per-IP and UTC-day reservation, conservative accounting for billed tokens and no unreserved retries. Fail closed if a reservation cannot be made or worst-case billing cannot be bounded. Retain exposure when a timeout leaves usage ambiguous. The public cap must be at most $5/day; an exclusive no-billing project is preferred when available. These controls require provider and concurrent integration tests.

### At 10,000 reports per day

Keep interactive computation in the browser and use server computation once per publish. Cache pinned public pricing snapshots and CDN-cache immutable public reports with invalidation for revocation. Pool database connections, index slugs and idempotency keys, and put email behind a bounded retry queue when demand requires it. Measure load, latencies and failure rates before selecting quotas or capacity.
