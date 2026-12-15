import type { ReactNode } from "react";
import { Brand, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";
import "./optimizer.css";

export default function OptimizeLayout({ children }: { children: ReactNode }) {
  return <>
    <a className="skip-link action action--primary" href="#optimizer-main">Skip to content</a>
    <SiteHeader />
    <main id="optimizer-main" className="optimizer-main" tabIndex={-1}>
      <Container>{children}</Container>
    </main>
    <footer className="site-footer"><Container><div className="footer-layout">
      <Brand /><p>Built for the Credex assignment, featuring the fictional company Meterline.</p>
    </div></Container></footer>
  </>;
}
