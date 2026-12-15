# TokenYield — Backend Schema & API Contracts
Version 1.0 · 15 December 2026

## 1. Principles
Supabase Postgres candidate, migration-based, private tables with RLS enabled and no anon/authenticated table policies; service role server-only. No user accounts. Public report data served via sanitized server route, never direct table access. Use dedicated DB permissions; no credentials in NEXT_PUBLIC_ except genuinely public values if needed. No raw AI prose, IP addresses, API keys or private contact data in public report or analytics. Retain only necessary fields; define deletion/contact process before launch. All schema below is proposed, not applied.

```mermaid
erDiagram
  REPORTS ||--o{ LEADS : references
  LEADS ||--o{ EMAIL_DELIVERIES : records
  REPORTS ||--o{ ANALYTICS_EVENTS : optional_reference
  LLM_BUDGET_DAYS ||--o{ LLM_RESERVATIONS : allocates
  REPORTS { uuid id PK
    text slug UK
    jsonb snapshot
    text catalog_version
    text quality_version
    timestamptz created_at }
  LEADS { uuid id PK
    uuid report_id FK
    text email_normalized
    text intent
    timestamptz created_at }
  EMAIL_DELIVERIES { uuid id PK
    uuid lead_id FK
    text state
    text idempotency_key UK }
  LLM_BUDGET_DAYS { date day PK
    bigint reserved_microusd
    bigint settled_microusd }
  LLM_RESERVATIONS { uuid id PK
    date day FK
    bigint reserved_microusd
    text state }
```

## 2. Tables
| Table | Fields / constraints |
|---|---|
| reports | id UUID PK; slug random >=128-bit entropy unique; idempotency_key unique per publish attempt, request_hash; sanitized snapshot JSONB with schema_version; catalog_version/quality_version; created_at; optional revoked_at; size bound. Immutable snapshot, no update route for visitors. Generic workload labels. |
| leads | id UUID PK; report_id FK; normalized email and original email if necessary; optional company/role/spend_band with length caps; intent enum report_email/call_interest/price_drop_interest; explicit consent timestamps and version; optional marketing consent separate; created_at; unique normalized email + report + intent to prevent spam. Private only. |
| email_deliveries | id UUID PK; lead_id FK; idempotency_key unique; provider_message_id nullable; state pending/sending/accepted/delivered/failed/unknown; attempts bounded; error_code sanitized; timestamps. No raw email body logs. |
| rate_windows | scope enum intake/lead/publish; subject_hash (HMAC of trusted IP, rotate secret per policy); window_start; count; PK(scope, subject_hash, window_start); expire old counters. Atomic increment and decision. |
| llm_budget_days | UTC day PK; reserved_microusd bigint >=0; settled_microusd bigint >=0; configured cap; request count; check total outstanding+settled <= cap. Cap <= 5,000,000 microUSD; operational target lower. |
| llm_reservations | id UUID PK; day FK; reserved_microusd bigint; settled_microusd nullable; state reserved/settled/unknown/released; created_at, settled_at; provider request reference optional; constraints and idempotent settlement. |
| analytics_events (optional) | id UUID PK; event_name allowlist; created_at; optional report_id FK; non-identifying properties JSONB allowlist; no raw descriptions, emails, company names, IPs or detailed model volumes. |

Catalog and model tier datasets are versioned source files, not mutable user records. Include snapshot inputs/results and evidence needed to reproduce; never expose internal/private fields. Define retention e.g. counters 7 days, reservations 30–90 days for reconciliation, lead/report retention explicitly disclosed; actual cleanup job only if implemented, otherwise document manual procedure. Revocation admin-only manual procedure; public noindex isn't confidentiality. Store consent version and timestamps.

## 3. Transactions and access control
Migration sequence: 001 tables/indexes/RLS, 002 atomic rate and budget RPCs, 003 report/lead idempotency and delivery state constraints. Use `security definer` only if necessary, fixed search_path, revoke public execution, grant service role only; use parameterized queries. Test direct anon access denied. Add indexes slug, report_id, normalized lead dedupe, UTC day, cleanup timestamps. Validate JSON snapshots at boundary, sanitize allowlist; never serialize whole database record or lead object in public responses.

### Budget reservation algorithm
In one transaction lock day row (or INSERT ... ON CONFLICT + row lock), check trusted IP rate and global quota, compute conservative max cost before call, ensure settled+outstanding+new <= cap, insert reservation, update counters. Call provider only on successful reservation. On reliable usage, settle atomically once; on ambiguous timeout retain reservation; release only with evidence of no billed call. If actual charge could exceed worst-case, adapter is not allowed until bounded. Unknown usage never triggers unreserved retry. Handle UTC rollover by accounting reservation to call start day and document provider billing boundary. Dedicated exclusive key with provider-side free quota/hard cap when available; app cannot protect usage outside its own key scope. DB failure -> fail closed. Intake works manually. Rate limits are proposed tunables: e.g. 5 intake requests/IP/hour, 3 emails/IP/hour, 20 publishes/IP/hour, global daily request ceiling; test and adjust for NAT without weakening cap. Lead form honeypot optional; no fake captcha.

## 4. API contracts (JSON, strict Zod schemas)
| Endpoint | Request | Response / failure |
|---|---|---|
| POST /api/intake | `{ description: string }`, length cap e.g. 4000 chars plus byte cap; no secrets | `{ status:'ok', lines:[...], inferredFields:[...], warnings:[...] }` or `{ status:'fallback', code, message }`; invalid 400, cap/rate 429, unavailable 503. No raw provider error. |
| POST /api/reports | `{ lines, assumptions, catalogVersion, publishConsent:true, idempotencyKey }` | `{ slug, url, createdAt }`; validate all fields, server recompute; stale version 409 with refresh/review, unavailable 503; request hash conflict 409. Never accept client-supplied savings as truth. |
| POST /api/leads | `{ slug, email, company?, role?, spendBand?, intent, consent, marketingConsent?, idempotencyKey }` | `{ status, emailStatus, reportUrl }`; no exposed lead data; validation 400, rate 429, email unavailable transparent failure/retry. Report must exist; no forced marketing consent. |
| GET /r/[slug] | path slug validated | sanitized report HTML; 404 on invalid/revoked; noindex; dynamic metadata. |
| GET /r/[slug]/opengraph-image | path slug validated | dynamic 1200×630 image derived from sanitized snapshot; safe generic fallback for invalid slug, no private data. |
| GET /api/health | none | safe readiness indicators only; no internal secrets/provider details. |

Standard error envelope `{ code, message, requestId }`; no stack trace or raw prompts. All POST requests enforce max body bytes, JSON content type, method and same-origin protections appropriate to public app; CSRF/origin checks where relevant. Public report and email creation rate-limited. Trusted platform IP extraction verified on deployment. Validate consent and sanitize text; escape rendering by framework, no raw HTML. Use secure random slugs, don't derive from email or sequential IDs.

## 5. Email behavior
Verify sender ownership, provider restrictions, arbitrary recipient delivery and free quota before committing integration. Use a dedicated transactional sender, plain text and accessible HTML with public report URL. Never include submitted email/company in public URL or OG. Store lead before email send, idempotent delivery; avoid duplicate send on retry; handle uncertain send separately. Only mark accepted after provider response, delivered only on actual delivery evidence. If provider blocked, keep share link functional, report requirement as unmet; do not simulate success. No scheduled alerts unless built and tested. No fake Meterline call booking. Keep email consent separate from marketing.

## 6. Environment variables (proposed names, verify providers)
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_DAILY_CAP_MICROUSD`, `LLM_DAILY_REQUEST_LIMIT`, `IP_HASH_SECRET`, `EMAIL_API_KEY`, `EMAIL_FROM`, `APP_BASE_URL`, `AI_INTAKE_ENABLED`, `EMAIL_ENABLED`. `.env.example` placeholders only; validate server startup; no secret defaults; fail closed by capability. `NEXT_PUBLIC_*` only nonsecret settings. Never print secrets in build logs. Rotate accidentally exposed keys immediately and remove from history as appropriate.

## 7. Verification
Run migrations in isolated test/dev, test RLS from anon client, test publication idempotency, public snapshot excludes leads/raw descriptions, invalid slug, concurrent cap reservation, timeout settlement, same-IP limits, email failure and retry, real deployed email and public OG. Capture actual results, not planned output. Verify backup/retention policy and account terms. No external paid service without owner approval.
