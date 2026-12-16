# TokenYield metrics

Working draft. This is an episodic lead-generation tool. Each team may run a serious analysis around a bill spike, model launch or annual renewal. Daily active users would reward repeat visits even if those visits never produce decisions or useful leads.

## North Star

**Weekly consented capacity inquiries from unique eligible reports.** An eligible result shows over $1,000 per month in modeled public-rate savings. Count the first recorded capacity inquiry for an eligible report and exclude internally identified synthetic examples. The measure combines a concrete outcome for the engineer with permission for a relevant sales conversation. It does not imply a booked meeting or revenue.

Three input metrics drive it:

1. **Qualified analysis starts by acquisition channel.** Track whether the agreed channels bring engineering leads with production workloads.
2. **Valid report completions per start.** Segment CSV and manual or AI-assisted entry when the future aggregate allows it. A low completion rate suggests input or review friction.
3. **Capacity inquiry rate among eligible reports.** Evaluate whether the explanation, evidence and optional follow-up are credible once a user sees their own result.

## First instrumentation and decision threshold

TokenYield records device-local counts and supports an optional server tally for starts, generated reports, CSV imports, publication, completed answer comparisons, capacity inquiries, report email requests, and confirmed alert subscriptions. The server aggregates by UTC day, event and sample/unclassified cohort. An authenticated operator can read the preceding 30 days. It counts actions rather than unique people or customers. Ingress limits use a separate keyed digest and the tally stores no contact, prompt, source workload, raw IP or usage values. A commercial pilot would still need agreed acquisition tagging, deduplicated eligible reports and consented lead outcomes before attributing conversion.

After **100 qualified starts**, change onboarding if **fewer than 35 valid reports** result. Review observed failure points and the genuine interview notes before changing defaults. If completion clears 35% but fewer than **5% of 40 eligible reports** give consented interest, investigate report credibility and whether the audience needs a capacity offer before expanding distribution. These are decision thresholds, not observed results.
