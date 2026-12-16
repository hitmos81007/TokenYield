import Link from "next/link";
import { ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import { CostDecimal as D } from "@/domain/engine/baseline";
import type { PublicSnapshot } from "@/domain/reports/contracts";
import { qualityLabels, taskLabels } from "@/domain/workload/workload";
import { usd } from "./format";
import { ShareLink } from "./share-link";
import { Waterfall } from "./waterfall";

const money = (input: string) => usd(new D(input));

export function SharedReport({ snapshot, url }: { snapshot: PublicSnapshot; url: string }) {
  const metrics = [
    ["Current monthly", snapshot.current], ["Optimized monthly", snapshot.optimized],
    ["Monthly savings", snapshot.savings], ["Annual potential", snapshot.annual],
  ];
  return <div className="report-stack public-report">
    <header className="optimizer-title">
      <span className="opt-title-icon"><ChartNoAxesCombined size={23} aria-hidden="true" /></span>
      <div><p className="small-label">Shared optimization report</p><h1>Where this LLM budget could go further</h1>
        <p>{snapshot.workloads.length} {snapshot.workloads.length === 1 ? "workload" : "workloads"} · Pricing checked {snapshot.pricingChecked}</p></div>
    </header>
    <section aria-label="Estimated expenditure" className="report-metrics">{metrics.map(([name, value], index) =>
      <div className={`opt-card metric${index > 1 ? " metric-positive" : ""}`} key={name}><h2>{name}</h2><p className="financial-value">{money(value)}</p></div>)}</section>
    <p className="opt-notice">{snapshot.reduction === null ? "Percentage reduction is undefined at zero current spend." : `${new D(snapshot.reduction).toFixed(1)}% estimated monthly reduction at public rates.`} Annual figures assume constant usage and rates.</p>
    {snapshot.pricingRange && <p className="opt-notice"><strong>OpenAI long-context pricing differs across official sources.</strong>{" "}
      Monthly savings across documented rates {money(snapshot.pricingRange.savings.low)}–{money(snapshot.pricingRange.savings.high)}.
      Headline spend uses the higher rates.</p>}
    {snapshot.meterline && <section className="opt-card report-chart meterline-highlight" aria-labelledby="public-meterline">
      <h2 id="public-meterline">Illustrative Meterline scenario</h2><p>Meterline is fictional. The assumed {snapshot.meterline.percent}% discount would add <strong>{money(snapshot.meterline.savings)}</strong> in monthly savings and bring illustrated spend to <strong>{money(snapshot.meterline.spend)}</strong>. The public-rate results above exclude this assumption.</p>
    </section>}
    <Waterfall rows={snapshot.waterfall.map(row => ({ ...row, cost: new D(row.cost), before: new D(row.before), savings: new D(row.savings) }))} />
    <section className="report-stack" aria-labelledby="shared-workloads"><div className="report-section-heading"><h2 id="shared-workloads">Workload breakdown</h2><p>Current and optimized monthly spending by workload.</p></div>
      {snapshot.workloads.map((line, index) => <article className="opt-card report-chart public-line" key={index}>
        <div className="report-section-heading"><p className="small-label">{taskLabels[line.original.task]}{line.original.sample ? " · Example" : ""}</p><h3>Workload {index + 1}</h3>
          <p>{line.original.requests.toLocaleString("en-US")} requests/mo · {line.original.input.toLocaleString("en-US")} input · {line.original.output.toLocaleString("en-US")} output tokens/request</p></div>
        <dl className="public-cost"><div><dt>Current</dt><dd>{money(line.current)}</dd></div><div><dt>Optimized</dt><dd>{money(line.optimized)}</dd></div><div><dt>Savings</dt><dd>{money(line.savings)}</dd></div></dl>
        <p><strong>{line.strategy === "replace" ? `Evaluate a switch from ${line.model.name} to ${line.target.name}.` : line.strategy === "route" ? `Evaluate routing ${line.proposal.routed}% of routine requests to ${line.target.name}.` : `Retain ${line.model.name}.`}</strong></p>
        <p><a className="source-link" href={line.model.source}>Current rates</a> · <a className="source-link" href={line.target.source}>Selected rates</a></p>
        {line.evidence && <p><strong>{line.evidence.label}.</strong> {line.evidence.observation} {line.evidence.limitation} <a className="source-link" href={line.evidence.source}>Quality evidence</a></p>}
        {line.actions.length > 0 && <ul className="shared-actions">{line.actions.map(action => <li key={action.label}><a className="source-link" href={action.source}>{action.label}</a><strong>{money(action.savings)}/mo marginal savings</strong></li>)}</ul>}
        <details className="opt-advanced"><summary>Original and selected assumptions</summary>
          <p>Current mode {line.original.existing}. Current prefix {line.original.currentBilling?.prefix ?? line.original.prefix}%, hit rate {line.original.currentBilling?.hit ?? line.original.hit}%, batch eligibility {line.original.currentBilling?.batch ?? line.original.batch}%.</p>
          <p>Proposed prefix {line.proposal.prefix}%, hit rate {line.proposal.hit}%, batch eligibility {line.proposal.batch}%, route share {line.proposal.routed}%, and replacement token volume {line.proposal.tokenVolume}% of the original.</p>
          <p>Original quality requirement: {qualityLabels[line.original.quality]}. Selected requirement: {qualityLabels[line.proposal.quality]}.</p>
        </details>
      </article>)}
    </section>
    <section className="opt-card report-chart sharing-card" aria-labelledby="shared-next"><h2 id="shared-next">Run your own estimate</h2>
      <p>This is a fixed shared snapshot. Pricing {snapshot.catalogVersion}, evidence {snapshot.qualityVersion}. Model fit and savings depend on representative validation.</p>
      <div className="report-form-actions"><Link className="action action--primary" href="/optimize">Analyze my workloads <ArrowUpRight size={17} /></Link></div>
      <ShareLink url={url} />
    </section>
  </div>;
}
