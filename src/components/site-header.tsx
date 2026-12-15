import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ActionLink, Container } from "./ui";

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
            <a href="#methodology">Methodology</a>
            <a href="#faq">FAQ</a>
          </nav>
          <ActionLink href="#blueprint" variant="secondary" className="header-action">
            Report preview <ArrowUpRight size={16} aria-hidden="true" />
          </ActionLink>
        </div>
      </Container>
    </header>
  );
}
