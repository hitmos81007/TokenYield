import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedReport } from "@/components/optimizer/shared-report";
import { findPublicReport } from "@/server/reports/public-report";
import { publicMetadata } from "@/domain/reports/social";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const report = await findPublicReport(slug);
  return report ? publicMetadata(report.snapshot, report.url) : { title: "Report unavailable · TokenYield", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function PublicReportPage({ params }: Props) {
  const report = await findPublicReport((await params).slug);
  if (!report) notFound();
  return <SharedReport snapshot={report.snapshot} url={report.url} />;
}
