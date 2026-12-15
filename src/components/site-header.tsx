import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "./ui";

export function Brand() {
  return (
    <Link href="/" className="wordmark">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      TokenYield
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <Container>
        <div className="header-layout">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <Link href="/#methodology">Methodology</Link>
            <Link href="/#faq">FAQ</Link>
          </nav>
          <Link href="/optimize" className="action action--secondary header-action">
            Workload builder <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </header>
  );
}
