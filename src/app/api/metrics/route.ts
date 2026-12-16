import { z } from "zod";
import { aggregateEvents, cohorts } from "@/domain/analytics";
import { reportRuntime } from "@/server/reports/config";
import { requestBody, subject } from "@/server/reports/service";

const payload = z.strictObject({ event: z.enum(aggregateEvents), cohort: z.enum(cohorts) });
const empty = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (process.env.PRODUCT_METRICS_ENABLED !== "true") return empty();
  const parsed = await requestBody(request, reportRuntime(), 160);
  if (parsed instanceof Response) return parsed;
  const value = payload.safeParse(parsed.input);
  if (!value.success) return new Response(null, { status: 400 });
  // The scoped subject is used only for rate limiting. Counts contain event, cohort and UTC day.
  await parsed.runtime.repository.rpc("record_product_event", { p_subject: subject(parsed.runtime.secret, "analytics", parsed.ip),
    p_event: value.data.event, p_cohort: value.data.cohort }).catch(() => undefined);
  return empty();
}
