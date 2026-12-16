import { reportRuntime } from "@/server/reports/config";
import { manageAlert } from "@/server/reports/price-alerts";

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "unsubscribe") return new Response(null, { status: 404 });
  return manageAlert(request, reportRuntime(), action);
}
