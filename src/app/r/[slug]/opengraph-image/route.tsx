import { reportImage } from "@/components/optimizer/report-image";
import { findPublicReport } from "@/server/reports/public-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const report = await findPublicReport((await params).slug);
  return reportImage(report?.snapshot ?? null);
}
