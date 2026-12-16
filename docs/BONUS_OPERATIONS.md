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

The lab shows the exact workload endpoints, then explains when their comparison is unavailable. The optional experiment is explicitly labelled Gemini 3.5 Flash-Lite versus Gemini 3.1 Flash-Lite and has no bearing on an unrelated recommendation. Both use documented Standard paid-equivalent pricing, despite documented free-tier availability. Google can reuse free-tier data. Only synthetic or public prompts are appropriate.

At the full input and output limits, Hydrogen alone exceeds the operational cap. Counting the supplied text does not provide an authoritative upper bound on all provider-billed input. The shared DB reservation rejects such a pair before inference. The 3.5/3.1 pair also needs 841,933 microUSD available on the same UTC ledger. The app never retries an ambiguous request and retains the hold if measured usage is incomplete. Review the [provider prices](https://aistudio.google.com/docs/pricing) and [token documentation](https://aistudio.google.com/docs/tokens) before changing models or bounds.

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
