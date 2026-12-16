export const PRODUCT_METRICS_KEY = "tokenyield.product-counts";
export const REPORT_EVENT_PENDING_KEY = "tokenyield.local-report.metric-pending";
export const aggregateEvents = ["analysis_started", "report_generated", "csv_imported", "report_published", "comparison_completed",
  "call_interest", "report_email", "price_alert_subscribed"] as const;
const events = [...aggregateEvents, "price_drop_interest"] as const;
export const cohorts = ["sample", "unclassified"] as const;
type Event = (typeof events)[number];
type Cohort = (typeof cohorts)[number];
type Counts = Partial<Record<Cohort, Partial<Record<Event, number>>>>;
const maxCount = 100_000;

export function incrementProductCount(raw: string | null, event: unknown, cohort: unknown): Counts | null {
  if (!events.includes(event as Event) || !cohorts.includes(cohort as Cohort)) return null;
  const counts: Counts = {};
  try {
    const stored = raw && raw.length <= 4096 ? JSON.parse(raw) : null;
    for (const key of cohorts) {
      for (const name of events) {
        const value: unknown = stored?.[key]?.[name];
        if (typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= maxCount) {
          (counts[key] ??= {})[name] = value;
        }
      }
    }
  } catch { /* An unreadable record starts with zero counts. */ }
  const bucket = (counts[cohort as Cohort] ??= {});
  bucket[event as Event] = Math.min(maxCount, (bucket[event as Event] ?? 0) + 1);
  return counts;
}

export function recordProductEvent(event: Event, sample: boolean) {
  try {
    const storage = window.localStorage;
    const counts = incrementProductCount(storage.getItem(PRODUCT_METRICS_KEY), event, sample ? "sample" : "unclassified");
    if (counts) storage.setItem(PRODUCT_METRICS_KEY, JSON.stringify(counts));
  } catch { /* Analytics never blocks the application. */ }
  if (aggregateEvents.some(value => value === event)) {
    void fetch("/api/metrics", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, cohort: sample ? "sample" : "unclassified" }) }).catch(() => undefined);
  }
}
