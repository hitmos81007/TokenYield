# TokenYield architecture

## Implemented foundation

```mermaid
flowchart LR
    Browser --> Landing["GET / • server-rendered landing"]
    Browser --> Health["GET /api/health"]
    Browser --> Builder["GET /optimize • manual drafts"]
    Builder --> Draft["Validated browser localStorage"]
    Builder --> Intake["POST /api/intake • validated request"]
    Intake --> Gate["Trusted ingress + database reservation"]
    Gate --> Gemini["One bounded Gemini request"]
    Gemini --> Review["Validated fields + provenance • explicit review"]
    Review --> Builder
    Intake -->|Disabled or failed| Builder
    Builder --> Engine["Deterministic pricing engine"]
    Catalog["Static pricing and task evidence"] --> Engine
    Builder --> Confirmed["Confirmed draft in sessionStorage"]
    Confirmed --> Results["GET /optimize/results • private report"]
    Engine --> Results
    Tests["Vitest"] --> Engine
    Engine --> Schema["Zod workload and rate validation"]
    Engine --> Decimal["decimal.js arithmetic"]
```

- `src/app/` defines Next.js routes and renders the landing, the optimizer frame and the health endpoint. `src/components/optimizer/` holds the interactive form and private results.
- `src/domain/workload/` owns bounds, draft serialization and validated input. The builder preserves input strings so a blank never silently becomes zero.
- `src/domain/pricing/` validates and ships a pinned, typed rate snapshot. `src/domain/quality/` validates evidence references and enforces per-task tier and routine-scope rules.
- `src/domain/engine/` enumerates placements and billing modes, then produces segments, totals, evidence and the savings ledger. A confirmed workload freezes current cost before scenario changes. Typed projections provide all five financial views and the playbook. See [the methodology](docs/METHODOLOGY.md).
- `src/domain/intake/` validates shared workload fields, catalog identifiers and provenance. The client displays a separate review before copying any data into the draft.
- `src/server/intake/` owns validated configuration, trusted IP handling, bounded Gemini transport, and the PostgreSQL RPC repository. The App Router's server-only intake handler returns a manual fallback until these gates are configured and verified.
- `tests/` covers engine arithmetic with independent fixtures, source-file parity, draft boundaries and the automated browser workflow.

Next.js serves static public content and server handlers from one repository. React components compose the layout, and strict TypeScript and Zod cover compile-time and runtime input checks respectively. Tailwind v4 provides the styling foundation alongside semantic CSS and shared tokens. decimal.js preserves exact supported rates and products before presentation rounds them.

`GET /api/health` acknowledges the application process with `{"status":"ok"}` and `Cache-Control: no-store`. Health excludes configuration and external service probes. Manual analysis requires no secrets. Live intake uses only server-side environment settings.

## Report publication and lead capture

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
    Store --> Share["GET /r/:slug + dynamic social image"]
    Preview --> Lead["POST /api/leads • consent after publication"]
    Lead --> Claim["Atomic private lead and delivery claim"]
    Claim --> Email["One bounded Brevo request"]
    Email --> State["Accepted, failed or unknown"]
```

`src/domain/reports/` defines the strict publish/lead inputs and allowlisted snapshot contract. `src/server/reports/` owns persistence, origin checks, hashed quota subjects, and the transactional email adapter. The public route and PNG read the same saved values by slug. They do not re-run analysis against current rates. PostgreSQL separates report, contact and delivery tables, and only service-role RPCs can access the records. The manual experience works when database writes, AI or email are unavailable. See [the deployment and retention policy](docs/DEPLOYMENT.md).

### M4 entry, comparison and export

`usage-csv.ts` reads bounded UTF-8 CSV into an in-memory preview. It combines compatible token and request totals and creates editable values for the existing draft type. Only confirmed draft fields enter browser storage. The separate `/models` route imports the existing model catalog, task evidence and standard pricing calculation. Transferring a model uses a tab-local draft and waits for an explicit add action. `print-view.ts` projects the current deterministic report into a private print layout with generic workload labels. Printing does not call a backend.

The analytics module retains device-local counts and can send two fixed fields to the same-origin metrics route. When enabled, PostgreSQL stores only day, event, cohort and count. An hourly HMAC-based abuse window is separate from the counts and no cross-session identity is produced. Existing lead records remain in their purpose-limited tables. An authenticated operator can read 30 days of aggregate totals. See [METRICS.md](METRICS.md) for measurement gaps.

The manual draft remains editable after a review or provider failure. Every bar, contribution in the waterfall, cost composition, model comparison, scenario preset and implementation priority derives from the same typed result. Server publication recalculates from validated inputs and stores only a sanitized, immutable snapshot. Lead data remains private. Read the [TRD](docs/specs/02_TRD.md) and [backend schema](docs/specs/05_Backend_Schema.md) for detailed contracts.

### Cost and latency bounds

Intake allows at most 4,000 description characters, 24,576 body bytes, five extracted workloads and 4,096 requested output tokens. It makes a single provider request within a 12-second deadline. Before the call, the database locks a UTC-day budget row, checks the hourly IP and daily request quotas and reserves 488,653 microUSD. That amount values the model's full documented input limit, full model output ceiling for reasoning, and the requested visible-output budget at paid rates. Unknown usage retains the reservation. PostgreSQL validates the configured limit of at most $5/day.

The $1 operational intake cap has been verified with hosted PostgreSQL and a dedicated Gemini project with billing disabled. The absolute configuration ceiling is $5. The [operations notes](docs/INTAKE_OPERATIONS.md) describe the setup and limits.

### Optional capabilities

```mermaid
flowchart LR
  Blog["Independent publisher"] --> Loader["First-party script loader"]
  Loader --> Frame["Sandboxed calculator iframe"]
  Frame --> Baseline["Catalog and same decimal baseline"]
  Results["Private result and saved report"] --> Subscribe["Email opt-in and signed confirmation"]
  Subscribe --> Postgres["Private subscription and shared mail quotas"]
  Operator["Authenticated approved-version batch"] --> Reprice["Deterministic repricing"]
  Postgres --> Reprice
  Reprice --> Claim["Atomic notification and new immutable report"]
  Claim --> Brevo["One bounded notification attempt"]
  Results --> Validation["Optional model validation"]
  Validation --> Shared["Shared UTC budget reserves both calls"]
  Shared --> Gemini["Exact allowlisted endpoints"]
  Results --> Counts["Fixed event and cohort"]
  Counts --> Totals["Private UTC daily totals"]
```

The lightweight iframe uses the same Standard cost formula, requests no API or contact information, and exposes no messaging bridge to the publisher. Main application routes prohibit framing. Pricing uncertainty reuses the optimizer to evaluate every documented rate combination for the affected models.

Validation reserves at most 841,933 microUSD for the optional Gemini 3.5 Flash-Lite and 3.1 Flash-Lite pair, using full model input and reasoning limits and a 768-token visible answer cap. It consumes two existing request slots, applies a separate per-subject daily limit of one comparison and a global daily limit of three, and holds the combined reservation if either charge is unknown. Both requests share a 12-second deadline. The pair is a separate experiment. The inspected Hydrogen pair does not fit the shared cap at its documented maxima. A configured route and passing fixtures do not establish live inference.

Price alerts require email confirmation, store references to the original and last notified reports, and compare unchanged workload assumptions under a newly approved, higher catalog version. There are at most five subscriptions per worker batch. A durable claim is unique per subscription/version and consumes the same global 25/day and recipient 2/day email quota. The server performs no automatic resend of a pending or unknown external outcome.

### At 10,000 reports per day

10,000 reports/day averages about seven reports/minute. Load-test several times that rate to represent launch bursts, measuring p95 render time, PostgreSQL write latency, and queue age. Keep interactive computation in the browser and recompute only confirmed publications. Use pooled connections, index slug and idempotency keys, and cache immutable public responses with explicit revocation invalidation. Separate notification claims and sending through a bounded queue with reconciliation of unknown attempts. Store pricing versions as a durable build manifest and index alerts by affected model if sequential scanning exceeds a processing window. The daily AI cap and free email quotas stay enforced. Expanding those quotas would require a separate budget and capacity decision.
