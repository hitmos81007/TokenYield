import { reportRuntime } from "@/server/reports/config";
import { handlePublish } from "@/server/reports/service";

export const runtime = "nodejs";
export const maxDuration = 20;

export function GET() {
  const config = reportRuntime();
  return Response.json({ publishing: config !== null, email: Boolean(config?.mail),
    ...(config?.alertMail && { priceAlerts: true }) }, { headers: { "Cache-Control": "no-store" } });
}

export function POST(request: Request) {
  return handlePublish(request, reportRuntime());
}
