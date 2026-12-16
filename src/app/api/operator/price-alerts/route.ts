import { z } from "zod";
import { catalog } from "@/domain/pricing/catalog";
import { reportRuntime } from "@/server/reports/config";
import { isOperator } from "@/server/reports/operator";
import { processPriceAlerts } from "@/server/reports/price-alerts";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!isOperator(request, process.env.TOKENYIELD_OPERATOR_SECRET)) return new Response(null, { status: 404 });
  const runtime = reportRuntime();
  if (!runtime?.alertMail) return new Response(null, { status: 503 });
  const parameters = new URL(request.url).searchParams;
  if (parameters.get("version") !== catalog.version) return new Response(null, { status: 409 });
  const after = parameters.get("after");
  if (after !== null && !z.uuid().safeParse(after).success) return new Response(null, { status: 400 });
  try {
    return Response.json(await processPriceAlerts(runtime, after), { headers: { "Cache-Control": "no-store" } });
  } catch { return new Response(null, { status: 503 }); }
}
