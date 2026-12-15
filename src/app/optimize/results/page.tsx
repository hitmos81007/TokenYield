import type { Metadata } from "next";
import { ChartNoAxesCombined } from "lucide-react";
import { ResultsLoader } from "@/components/optimizer/results";

export const metadata: Metadata = {
  title: "Optimization report · TokenYield",
  robots: { index: false, follow: false },
};

export default function ResultsPage() {
  return <>
    <header className="optimizer-title">
      <span className="opt-title-icon"><ChartNoAxesCombined size={23} aria-hidden="true" /></span>
      <div><h1>Optimization report</h1><p>Review estimated savings, the selected strategies and the assumptions behind each change.</p></div>
    </header>
    <ResultsLoader />
  </>;
}
