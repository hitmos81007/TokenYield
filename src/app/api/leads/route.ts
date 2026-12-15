import { reportRuntime } from "@/server/reports/config";
import { handleLead } from "@/server/reports/service";

export const runtime = "nodejs";
export const maxDuration = 25;

export function POST(request: Request) {
  return handleLead(request, reportRuntime());
}
