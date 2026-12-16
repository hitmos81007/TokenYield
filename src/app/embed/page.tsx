import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import { CopyEmbed } from "@/components/widget/copy-embed";
import "../optimize/optimizer.css";

export const metadata: Metadata = { title: "Embed the cost calculator · TokenYield",
  description: "Add the TokenYield monthly LLM cost calculator to an article or website." };

const snippet = '<script src="https://credex-swart.vercel.app/widget.js" defer></script>';

export default function EmbedPage() {
  return <><SiteHeader /><main id="main" className="optimizer-main"><Container>
    <header className="optimizer-title"><div><p className="small-label">TokenYield widget</p><h1>Put LLM pricing in your article</h1>
      <p>Give readers a monthly cost estimate without sending them away from your page.</p></div></header>
    <div className="report-stack">
      <section className="opt-card report-chart"><h2>Install with one line</h2>
        <p>Place the script in a custom HTML block where you want the calculator to appear.</p>
        <CopyEmbed snippet={snippet} />
        <p>The frame fills its container up to 720 pixels. It reserves 630 pixels of height and scrolls at narrower widths or larger text sizes. The widget calculates locally and requests no contact details.</p>
      </section>
      <section className="opt-card report-chart"><h2>Try the widget</h2>
        <iframe title="TokenYield monthly LLM cost calculator preview" src="/widget" width="100%" height="630"
          loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" style={{ display: "block", border: 0, maxWidth: 720 }} />
      </section>
    </div>
  </Container></main></>;
}
