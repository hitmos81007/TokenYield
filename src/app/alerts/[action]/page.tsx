import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { ManageAlert } from "@/components/optimizer/price-alert";
import "../../optimize/optimizer.css";

export const metadata: Metadata = { title: "Manage price alerts · TokenYield", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function AlertPage({ params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "unsubscribe") notFound();
  return <><SiteHeader /><main className="optimizer-main"><Container>
    <section className="opt-card report-chart"><h1>{action === "confirm" ? "Confirm price alerts" : "Unsubscribe from price alerts"}</h1>
      <p>This changes email notifications for a single shared report.</p><ManageAlert action={action} />
    </section>
  </Container></main></>;
}
