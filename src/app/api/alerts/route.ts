import { reportRuntime } from "@/server/reports/config";
import { subscribe } from "@/server/reports/price-alerts";

export const maxDuration = 20;
export function POST(request: Request) {
  return subscribe(request, reportRuntime());
}
