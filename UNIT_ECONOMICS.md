# TokenYield unit economics

Working draft in USD. Meterline is fictional. Contract sizes, labor, channel yields, conversion and retention are assumptions. They are separate from the app’s public list-price estimates.

## Customer value and acquisition cost

Assume an annual gateway and committed-capacity contract of **$18,000 ACV**, or $1,500 in monthly recurring revenue. At a **55% gross margin**, the gross profit contribution is **$9,900 per contract-year**, or **$825 per active month**, after capacity and serving cost. Assume operator labor equivalent to $60/hour. Direct ad spend is $0.

| Channel | Labor | Expected valid reports | CAC at 8% report-to-booked-call × 25% call-to-paid |
|---|---:|---:|---:|
| Warm practitioner outreach | 12 h × $60 = $720 | 30 | $1,200 |
| Practitioner communities | 10 h × $60 = $600 | 30 | $1,000 |
| Meterline account channel | 6 h × $60 = $360 | 25 | $720 |
| Public launch | 8 h × $60 = $480 | 15 | $1,600 |
| Total | **$2,160** | **100** | **$1,080 blended** |

At the assumed 2% blended conversion, 100 reports lead to eight booked calls and two paid customers. The estimates use expected conversions per channel, so decimals represent planning probabilities, not fractional accounts. CAC includes the stated channel labor. Assume another $300 per month for shared evaluation, hosting and sales-operations overhead in a commercial rollout. The assignment deployment uses its existing resources.

## Break-even and sensitivity

A 100-report cohort costs $2,460 including that month’s fixed overhead. On first-year gross profit, the continuous break-even report-to-paid rate is **$2,460 ÷ (100 × $9,900) = 0.249%**. With a 25% call-to-paid rate, report-to-call must reach **1.0%** after rounding. With an 8% report-to-call rate, call-to-paid must reach **3.11%**. A real cohort needs whole contracts. One paid contract covers the modeled first-year cohort cost, while three active customers are needed to cover that same $2,460 in one month of gross contribution.

If report-to-call falls to 4% and call-to-paid to 15%, report-to-paid falls to 0.6%. Blended labor CAC rises to $3,600 before overhead, with an estimated $825/month contribution. The first-year calculation remains positive if customers stay and pay, while payback slows and fewer users justify expanding the funnel.

## Path to $1M ARR by month 18

$1,000,000 ÷ $18,000 requires at least **56 active customers** at the end of month 18. Suppose months 1–6 produce 100 valid reports per month and months 7–17 produce 250 per month. At 2% report-to-paid and a one-month conversion lag, **3,350 reports yield 67 paid accounts** by month 18. Up to 11 account losses leave 56 active, or **$1,008,000 ARR**. Month-18 reports contribute no conversions in this model.

This requires the technical audience to contain sufficiently large qualified workloads, two initial customer wins per 100 reports, channels that scale to 250 monthly reports, capacity at the assumed margin, and sales follow-up that sustains the one-month lag. At 0.6% conversion the same report volume yields about 20 wins before churn, or roughly $360,000 ARR, so the 18-month target would fail.
