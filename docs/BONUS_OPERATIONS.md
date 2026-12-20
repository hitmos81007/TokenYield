# Bonus operations

## Feature flags

Manual estimates, the widget and CSV work with no secrets. Optional server features start disabled.

| Variable | Purpose |
|---|---|
| MODEL_COMPARISON_ENABLED and MODEL_COMPARISON_VERIFIED | Enable both only after protected proof using an authorized billing-disabled project, exact model IDs and the shared $1 guard. |
| PRICE_ALERTS_ENABLED | Enable after the protected consent, unsubscribe, quota, deduplication and Brevo gates pass. |
| PRICE_ALERT_TOKEN_SECRET | Stable, randomly generated server key for opt-in and unsubscribe signatures. Preserve it across rollouts. |
| PRODUCT_METRICS_ENABLED | Enable after hosted aggregate and ingress verification. |
| TOKENYIELD_OPERATOR_SECRET | Strong random bearer secret for the two private operator routes. Keep it separate from provider keys. |

Existing report enablement, trusted ingress, Supabase credentials, email sender verification, Brevo quotas and the $1 shared Gemini protection still apply.

## Model answer comparison

The lab shows the exact workload endpoints and offers manual paste-and-compare when their live pair is unavailable. The Gemini 3.5 Flash-Lite and Gemini 3.1 Flash-Lite adapter uses documented Standard paid-equivalent pricing. Both endpoints are present in catalog `usd-2026-12-20.1`. The 3.1 placement applies only to routine classification and requires an economy quality setting for full replacement. Google can reuse free-tier data. Use only synthetic or public prompts for protected verification.

At the full input and output limits, Hydrogen alone exceeds the operational cap. Counting the supplied text does not provide an authoritative upper bound on all provider-billed input. The shared DB reservation rejects such a pair before inference. The 3.5/3.1 pair also needs 841,933 microUSD available on the same UTC ledger. The app never retries an ambiguous request and retains the hold if measured usage is incomplete. Review the [provider prices](https://aistudio.google.com/docs/pricing) and [token documentation](https://aistudio.google.com/docs/tokens) before changing models or bounds.

## Recorded transcription

The optional fallback captures mono 16 kHz PCM in an AudioWorklet. The server accepts only canonical WAV with internally consistent sizes and a maximum of 30 seconds or 960,044 bytes. A separate affirmative consent action uploads a single recording to Groq's `whisper-large-v3-turbo` transcription endpoint. The transcript is editable and enters Gemini intake only if the user subsequently submits the description. TokenYield stores neither recording nor transcript server-side. Review the provider's [retention terms](https://console.groq.com/docs/your-data) before any live test.

Groq documents $0.04 per audio hour with a ten-second billing minimum, 25 MB attachments and a 25 MB free-plan file limit. Its current free-plan table shows 10 requests/minute, 100 requests/day, 1,800 audio seconds/hour and 7,200 audio seconds/day. Check the dedicated project's actual quota. [Speech documentation](https://console.groq.com/docs/speech-to-text), [rate limits](https://console.groq.com/docs/rate-limits)

Each call reserves 334 microUSD within the shared $1 UTC-day ledger. The transaction also limits recording to three calls per hashed client per UTC day and 25 globally, for a maximum dedicated paid-equivalent allowance of 8,350 microUSD. Successful calls account for the full conservative bound. Timeouts and unclear provider responses retain it. No automatic retry is sent.

Provision `GROQ_TRANSCRIPTION_API_KEY` on each intended environment as a sensitive variable. The additive migration `202612200001` was applied and verified on hosted Supabase. Preview testing uses the branch-scoped `TRANSCRIPTION_ENABLED=true` and `TRANSCRIPTION_PREVIEW_TEST=true` flags. Production uses `TRANSCRIPTION_ENABLED=true` and `TRANSCRIPTION_VERIFIED=true` following the owner's physical Preview test. The Preview test flag has no Production scope.

## Price changes

1. Review official rates, update the checked pricing version, and deploy. Never set an approved version from a scraped feed.
2. Pass the exact deployed USD catalog version via `POST /api/operator/price-alerts?version=<catalog>` with the bearer secret. The response contains aggregate counts plus an opaque `nextAfter` cursor. Pass it as `after` to walk successive batches of up to five.
3. An email-confirmed subscription is evaluated only against a newer approved catalog. If estimated monthly public-rate savings change by at least $1 against the last notified snapshot, the worker links a new sanitized report and the immutable original. Below-threshold changes can accumulate across versions. Incompatible workloads are deferred for operator review.
4. Confirmation and notices consume the existing shared recipient and global email quotas. An ambiguous or pending provider attempt is intentionally not retried. Revocation or unsubscribe prevents later claims, and the worker rechecks it immediately before dispatch. A notice already in flight can reach the inbox. Confirm and unsubscribe links are scoped, signed, kept in URL fragments and require an explicit action.
5. The GitHub Actions schedule runs only when the repository variable `TOKENYIELD_APPROVED_CATALOG` is set to a reviewed deployed version and its `TOKENYIELD_OPERATOR_SECRET` matches Vercel. It processes up to 20 subscriptions daily across four batches. Set the variable only after approval. Clear it to stop scheduled processing. This is catalog processing, not continuous discovery of provider changes.

## Metrics and retention

`GET /api/operator/metrics` requires the operator bearer and returns up to 30 UTC days of event, cohort and totals. The analytics table contains no per-person identity. Keep short-lived quota windows separate and periodically purge expired windows as part of administrative retention. Keep subscription contacts private, revoke expired or unwanted enrollment as appropriate, and coordinate token secret rotation with unsubscribe-link validity.

## M4D protected verification window

On 2026-12-16 at 03:46 UTC the shared ledger had 512,341 microUSD available. The approved Flash-Lite pair needs 841,933. Recheck at or after 2026-12-17 00:00 UTC (05:30 IST), before either inference. Reconfirm the dedicated project's billing status privately. Successful model metadata reads establish API visibility. They do not establish billing status or answer delivery.

Verify the remaining recipient and global quota immediately before a protected alert test. Use a synthetic subscription and send only the separately authorized notification. Check the updated link, the Brevo delivery event and signed unsubscribe. Production enrollment and scheduling are independent gates. Scheduling also requires explicit approval of the exact deployed catalog version.

M4D passed protected notification delivery using a separately authorized alternative inbox. Production enrollment is enabled. Mohit subsequently approved deployed catalog `usd-2026-12-16.2`, and the schedule is configured for 04:23 UTC daily. A manually dispatched run executed the same protected worker and found no eligible subscriptions. It sent no notifications. The schedule processes the pinned catalog. Any later version needs review and explicit approval before changing the variable. [Hosted workflow run](https://github.com/hitmos81007/TokenYield/actions/runs/49714393745)
