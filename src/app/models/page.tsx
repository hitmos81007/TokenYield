import type { Metadata } from "next";
import { Layers3 } from "lucide-react";
import { ModelExplorer } from "@/components/optimizer/model-explorer";
import { Brand, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { catalog } from "@/domain/pricing/catalog";
import "../optimize/optimizer.css";
import "./explorer.css";

export const metadata: Metadata = {
  title: "Model pricing explorer · TokenYield",
  description: "Compare official LLM model prices, task evidence, context limits and estimated monthly spend.",
};

export default function ModelsPage() {
  return <>
    <a href="#optimizer-main" className="skip-link">Skip to content</a>
    <SiteHeader />
    <main id="optimizer-main" className="optimizer-main" tabIndex={-1}>
      <Container>
        <header className="optimizer-title">
          <span className="opt-title-icon"><Layers3 size={23} aria-hidden="true" /></span>
          <div><h1>Model pricing explorer</h1><p>Compare endpoints on the same workload, then open the builder to test optimization levers.</p></div>
        </header>
        <ModelExplorer catalog={catalog} />
      </Container>
    </main>
    <footer className="site-footer"><Container><div className="footer-layout">
      <Brand /><p>Built for the Credex assignment, featuring the fictional company Meterline.</p>
    </div></Container></footer>
  </>;
}
