import type { Metadata } from "next";
import { CostWidget } from "@/components/widget/cost-widget";
import { catalog } from "@/domain/pricing/catalog";
import "./widget.css";

export const metadata: Metadata = { title: "Monthly LLM calculator · TokenYield", robots: { index: false, follow: true } };

export default function WidgetPage() {
  return <main className="widget-main"><CostWidget catalog={catalog} /></main>;
}
