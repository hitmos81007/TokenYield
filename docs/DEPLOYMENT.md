# Deploy TokenYield and operate its data

## Existing project

The owner confirmed the plan permits the assignment demonstration. Vercel project `credex` was already connected to `hitmos81007/TokenYield` with production branch `main`. The production alias is [credex-swart.vercel.app](https://credex-swart.vercel.app). The project uses the Next.js preset and `package.json` pins Node 24. Keep the existing Git integration so deployments only receive tracked source. Confirm every deployment’s revision before testing. [Vercel environment variables](https://vercel.com/docs/environment-variables), [Node runtime selection](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Hobby terms](https://vercel.com/legal/terms#4-hobby-plan).

The protected test branch is `codex/m3-verification`. Its [stable preview alias](https://credex-git-codex-m3-verification-hitmos81007-7466s-projects.vercel.app) redirects unauthenticated traffic to Vercel sign-in. Use the branch's exact origin for `APP_BASE_URL` and the Gemini model and quota values from `.env.example`. Use the same `IP_HASH_SECRET` on Preview and Production whenever they share the quota database. Keep Production integration flags off while running protected acceptance checks.

Use the normal signed-in browser for protected verification. During M3, `vercel curl` created a project-wide automation bypass while attempting a protected probe. The generated secret was revoked and the project’s Vercel Authentication setting was verified afterward. [Vercel automation bypass behavior](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation).

## Bring up the protected environment

1. Use an isolated Supabase project. Review and apply the SQL files in `supabase/migrations/` in order. Check that the expected RPCs exist, anonymous reads and writes fail, and the service role can only use the intended RPCs for these tables. Keep the database host and keys in server-only Vercel variables. The app currently expects the hosted project URL and a **legacy service-role JWT**. A publishable key or `sb_secret_*` needs a separately tested adapter change. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
2. Configure the Preview environment’s `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_BASE_URL` and `IP_HASH_SECRET`. Use the exact HTTPS origin of the protected deployment with no trailing slash, and a high-entropy secret at least 32 characters long. Keep Vercel’s system environment variables exposed. Confirm a fresh anonymous browser cannot access the protected preview.
3. Confirm deployment protection before using preview-only `REPORTS_INGRESS_VERIFIED=true` and `REPORTS_ENABLED=true` for verification. Compare the application’s trusted identity across requests from the same network with conflicting client-supplied forwarding headers. Retest from another network if the ingress setup changes. Keep raw IPs and contact data out of output and logs. Check immutable scenario links, redaction and lead rate limits before setting either flag in Production. [Vercel request headers](https://vercel.com/docs/headers/request-headers).
4. For email, set `EMAIL_PROVIDER=brevo` with the Brevo `EMAIL_API_KEY` and authorized `EMAIL_FROM`. Verify the sender and transactional sending in Brevo, then set `EMAIL_SENDER_VERIFIED=true` and `EMAIL_ENABLED=true` in the protected deployment. Redeploy. Publish a synthetic report, verify the link, send once to the authorized external inbox, and check the matching delivery event or confirm inbox receipt. The API's `messageId` records provider acceptance. The app leaves confirmed delivery to an operator with matching evidence. [Brevo sending API](https://developers.brevo.com/reference/send-transac-email) · [Transactional events](https://developers.brevo.com/reference/get-email-event-report)
5. For AI, finish the independent [intake operations gate](INTAKE_OPERATIONS.md). Verify the database RPCs, ingress and dedicated billing settings before using preview-only `AI_INTAKE_ENABLED=true` and `AI_INTAKE_SAFETY_VERIFIED=true` to exercise the first real model call. Keep both Production flags false until the complete protected test passes. Any configuration change requires a new deployment.
6. Verify the manual path and `/api/health` over public HTTPS, then promote only the verified capabilities. Exercise production in a fresh browser. Check published metadata and PNG, record the authorized delivery and live safety evidence, and run mobile Lighthouse on the actual production alias. Leave unavailable features disabled.

## Limits and private records

Publication allows 20 new reports per hashed IP per UTC hour. Leads allow three submissions per hashed IP per UTC hour. Each normalized recipient can claim two emails per UTC day, with 25 global email claims per UTC day. PostgreSQL locks the relevant counter rows, and these quotas apply before a provider call. Duplicate email requests do not claim another delivery. Earlier counters can count attempts denied by a later quota. They do not represent sends.

Lead and report rows store consent versions and timestamps. Contact and optional company fields are private. Only an authorized operator should view those records, after confirming the request through the channel in which it was received. Avoid exporting contact data. Keep email sends for existing reports to the fixed report-email template. There is no bulk email, marketing enrollment or price monitoring.

The application does not run a cleanup scheduler. An authorized database administrator should review counters after seven days, leads and delivery state after 30 days, and public reports after 90 days. For an approved removal request, revoke the specific report by `slug` and set `revoked_at` to `now()`. The route and PNG both stop serving revoked reports, while copies or crawler caches may remain. Permanently deleting a report also deletes associated lead and delivery rows. For a contact-only removal, delete the verified lead row and its delivery state cascades. Review the targeted rows and applicable retention needs before executing deletion. Provider records follow the provider’s own deletion and retention process.

Pending or unknown email outcomes keep their delivery claim. Reconcile using the provider event and stored message ID before any administrative action. The adapter sends the durable delivery UUID as Brevo’s `headers.idempotencyKey`. Brevo documents a 15-minute window, and the database claim remains the primary duplicate-send protection. [Brevo idempotency](https://developers.brevo.com/changelog/2021/11/10)

### Hosted migration commands

Run these commands from the repository root with the Supabase CLI. Obtain `<project-ref>` from the configured `https://<project-ref>.supabase.co` URL for the dedicated project. The CLI uses management or database authentication. The legacy service-role JWT is scoped to the data API.

```sh
npx supabase@3.6.0 login --output-format text
npx supabase@3.6.0 link --project-ref <project-ref> --output-format text
npx supabase@3.6.0 migration list --linked
npx supabase@3.6.0 db push --linked --dry-run
npx supabase@3.6.0 db push --linked --yes
npx supabase@3.6.0 migration list --linked
```

Run the write command after the dry run lists only the intended pending files. If Supabase requests a database password, enter it in the CLI’s private prompt or supply it through the local secret environment. [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-db-push)

## Rollback

Disable the affected feature’s write or enable flags, redeploy, and verify manual calculation. Disable `REPORTS_ENABLED` to stop publishing and submitting leads while keeping existing public reports readable if storage remains configured. Revoke a specific publication in the database if it needs to be removed. On a deployment regression, use Vercel’s rollback to the previous verified deployment. Keep additive database migrations in place and back up before any separately authorized destructive migration. Confirm the earlier deployment’s environment flags and capture fresh health and manual-path evidence. [Vercel rollback](https://vercel.com/docs/cli/rollback).
The [bonus operations runbook](BONUS_OPERATIONS.md) covers gated capabilities, the approved-catalog worker, optional GitHub scheduling and private metrics reporting.
