import { reportRuntime } from "@/server/reports/config";
import { isOperator } from "@/server/reports/operator";

export async function GET(request: Request) {
  if (!isOperator(request, process.env.TOKENYIELD_OPERATOR_SECRET)) return new Response(null, { status: 404 });
  const runtime = reportRuntime();
  if (!runtime || process.env.PRODUCT_METRICS_ENABLED !== "true") return new Response(null, { status: 503 });
  try {
    return Response.json(await runtime.repository.rpc("read_product_totals", {}), { headers: { "Cache-Control": "no-store" } });
  } catch { return new Response(null, { status: 503 }); }
}
