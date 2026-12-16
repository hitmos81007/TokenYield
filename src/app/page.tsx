import { ArrowDown, ArrowRight, Braces, GitCompareArrows, ListChecks, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { ReportBlueprint } from "@/components/report-blueprint";
import { Brand, SiteHeader } from "@/components/site-header";
import { ActionLink, Card, Container } from "@/components/ui";

const steps = [
  {
    icon: Braces,
    title: "Understand your baseline",
    description: "Use request volumes, token counts and published rates to see where your LLM spend goes.",
  },
  {
    icon: GitCompareArrows,
    title: "Compare eligible changes",
    description: "Evaluate model changes, routing, caching and batching against the quality each task requires.",
  },
  {
    icon: ListChecks,
    title: "Decide what to test first",
    description: "See the assumptions and estimated savings behind each change, then prioritize a rollout.",
  },
];

const questions = [
  {
    question: "Can I run an analysis today?",
    answer: "Yes. Enter your workloads in the builder, or load the labelled example to explore a calculated report.",
  },
  {
    question: "Is my data stored?",
    answer: "Your draft stays in this browser. If you choose to publish a report, its models, volumes and savings become visible to anyone with the link. Optional contact details stay private.",
  },
  {
    question: "How accurate is this?",
    answer: "Each report shows its published rates and assumptions. Your invoice may differ because of negotiated terms, billing details or changes in traffic.",
  },
  {
    question: "Will I need an account or an API key?",
    answer: "You can use the builder without an account or your provider’s API key.",
  },
  {
    question: "How will TokenYield account for quality?",
    answer: "Set a quality requirement per workload. Model comparisons expose the evidence and trade-offs so you can choose what to test.",
  },
];

export default function LandingPage() {
  return (
    <>
      <a className="skip-link action action--primary" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <section className="hero" aria-labelledby="hero-heading">
          <Container>
            <div className="hero-layout">
              <div className="hero-copy">
                <p className="product-label"><span aria-hidden="true" /> LLM cost intelligence</p>
                <h1 id="hero-heading">Cut your LLM bill without blindly <span>cutting quality.</span></h1>
                <p className="hero-description">Explore transparent, evidence-backed savings across your AI workloads, with practical model recommendations and a clear optimization plan.</p>
                <div className="hero-actions">
                  <Link href="/optimize" prefetch={false} className="action action--primary">Analyze my workloads <ArrowRight size={18} aria-hidden="true" /></Link>
                  <ActionLink href="#methodology" variant="secondary">How it works <ArrowDown size={17} aria-hidden="true" /></ActionLink>
                </div>
                <p className="hero-status">Six providers · Public list prices · Private report preview</p>
              </div>
              <ReportBlueprint />
            </div>
          </Container>
        </section>

        <section id="methodology" className="methodology" aria-labelledby="methodology-heading" tabIndex={-1}>
          <Container>
            <div className="section-intro">
              <h2 id="methodology-heading">From LLM spend to an action plan</h2>
              <p>Compare published rates and decide what to change first.</p>
            </div>
            <div className="method-grid">
              {steps.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="method-card">
                  <span className="icon-tile icon-tile--brand"><Icon size={21} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </Card>
              ))}
            </div>
          </Container>
        </section>

        <section id="faq" className="faq" aria-labelledby="faq-heading" tabIndex={-1}>
          <Container>
            <div className="faq-layout">
              <div className="section-intro">
                <h2 id="faq-heading">Frequently asked questions</h2>
              </div>
              <div className="faq-items">
                {questions.map(({ question, answer }) => (
                  <details key={question}>
                    <summary>
                      {question}
                      <Plus className="faq-expand" size={18} aria-hidden="true" />
                      <Minus className="faq-collapse" size={18} aria-hidden="true" />
                    </summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </Container>
        </section>
      </main>
      <footer className="site-footer">
        <Container>
          <div className="footer-layout">
            <Brand />
            <a className="source-link" href="/embed">Embed calculator</a>
            <p>Built for the Credex assignment, featuring the fictional company Meterline.</p>
          </div>
        </Container>
      </footer>
    </>
  );
}
