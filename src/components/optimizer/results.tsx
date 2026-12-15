"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronDown } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { catalog } from "@/domain/pricing/catalog";
import { providerNames } from "@/domain/pricing/schema";
import { qualityEvidence } from "@/domain/quality/placements";
import { METERLINE_PERCENT, optimizeWorkloads, type OptimizationReport } from "@/domain/engine/optimize";
import { CostDecimal } from "@/domain/engine/baseline";
import { readDraft, REPORT_KEY, validateDraft } from "@/domain/workload/draft";
import { routingReason, taskLabels } from "@/domain/workload/workload";
import { usd, volume } from "./format";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

function SavedResults() {
  const [report] = useState(() => {
    try {
      const draft = readDraft(() => window.sessionStorage, REPORT_KEY);
      const lines = draft.lines.flatMap(line => validateDraft(line).workload ?? []);
      return lines.length === draft.lines.length ? optimizeWorkloads(lines, catalog, qualityEvidence) : null;
    } catch {
      return null;
    }
  });
  return report ? <OptimizationResults report={report} /> : <section className="opt-card opt-placeholder">
    <h2>No report in this tab yet</h2><p>Configure your workloads and calculate an optimization estimate.</p>
    <Link className="action action--primary" href="/optimize">Open workload builder</Link>
  </section>;
}

export function ResultsLoader() {
  return useSyncExternalStore(subscribe, client, server) ? <SavedResults /> : <p className="opt-card opt-placeholder">Loading your analysis…</p>;
}

type Cost = InstanceType<typeof CostDecimal>;
type Line = OptimizationReport["lines"][number];

function Bar({ amount, max, optimized = false }: { amount: Cost; max: Cost; optimized?: boolean }) {
  const width = max.isZero() ? 0 : amount.div(max).mul(100).toNumber();
  return <span aria-hidden="true" className={`report-track${optimized ? " improved" : ""}`}><i style={{ width: `${width}%` }} /></span>;
}

function SpendChart({ report }: { report: OptimizationReport }) {
  const maximum = CostDecimal.max(...report.lines.map(line => line.current));
  return (
    <figure className="opt-card report-chart">
      <figcaption><h2>Current vs. optimized</h2><p>Monthly expenditure by workload · USD</p></figcaption>
      <ul className="grouped-bars">
        {report.lines.map(line => <li key={line.line.id}>
          <h3>{line.line.name}</h3>
          <div className="bar-row"><span>Current</span><Bar amount={line.current} max={maximum} /><strong>{usd(line.current)}</strong></div>
          <div className="bar-row"><span>Optimized</span><Bar amount={line.optimized} max={maximum} optimized /><strong>{usd(line.optimized)}</strong></div>
        </li>)}
      </ul>
    </figure>
  );
}

function SavingsChart({ report }: { report: OptimizationReport }) {
  const items = [{ label: "Current", cost: report.current, savings: null }, ...report.steps];
  const maximum = CostDecimal.max(...items.map(item => item.cost));
  return (
    <figure className="opt-card report-chart">
      <figcaption><h2>Savings waterfall</h2><p>Spend remaining after each step · USD/month</p></figcaption>
      <ol className="waterfall">
        {items.map((step, index) => <li key={step.label}>
          <div><h3>{step.label}</h3><strong>{usd(step.cost)}</strong></div>
          <Bar amount={step.cost} max={maximum} optimized={index > 0} />
          {step.savings && <small>{step.savings.lt(0) ? `Added ${usd(step.savings.abs())}` : `Saved ${usd(step.savings)}`}</small>}
        </li>)}
      </ol>
    </figure>
  );
}

function LineDetails({ line }: { line: Line }) {
  const selected = line.selected;
  const option = selected.target;
  const reason = selected.strategy === "replace"
    ? `Move this workload to ${option.name}. The candidate passes the task, quality and capacity rules at the entered token volume.`
    : selected.strategy === "route"
      ? `Route ${line.line.routed}% of routine requests to ${option.name} and keep the remainder on ${line.model.name}. Validate the split before applying it.`
      : line.savings.gt(0)
        ? `Keep ${line.model.name} and apply the lower-cost billing modes shown below.`
        : `Keep ${line.model.name}. No evaluated strategy reduces the current estimate.`;
  return (
    <details className="opt-card workload-result" open>
      <summary>
        <div><span className="small-label">{taskLabels[line.line.task]}{line.line.sample && " · Example"}</span><h3>{line.line.name}</h3></div>
        <span className="result-saved">{usd(line.savings)} saved/mo</span><ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="workload-result-body">
        <p className="result-reason">{reason}</p>
        <p><a className="source-link" href={line.model.pricingSource}>{line.model.name} current pricing <ArrowUpRight size={14} /></a></p>
        {selected.strategy === "route" && <p className="opt-muted">{routingReason(line.line.task)} Batch eligibility is independent of routing in this estimate.</p>}
        {line.selectedEvidence && <p className="opt-muted">{line.selectedEvidence.observation} {line.selectedEvidence.limitation} <a className="source-link" href={line.selectedEvidence.source}>Quality source</a></p>}
        <div className="report-table-wrapper">
          <table className="report-table">
            <caption>Monthly savings ledger</caption>
            <thead><tr><th scope="col">Step</th><th scope="col">Spend</th><th scope="col">Marginal savings</th></tr></thead>
            <tbody>
              <tr><th scope="row">Current</th><td>{usd(line.current)}</td><td>—</td></tr>
              {line.steps.map((step, index) => <tr key={step.label}><th scope="row">{index === 0 ? line.label : step.label}</th><td>{usd(step.cost)}</td><td>{usd(step.savings)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <h4>Ranked full-model alternatives</h4>
        {line.alternatives.length > 0 && <ul className="alternate-models">
          {line.alternatives.map(candidate => <li key={candidate.model.id}>
            <div><strong>{candidate.model.name}</strong><span>{providerNames[candidate.model.provider]} · {candidate.evidence.tier}</span></div>
            <strong>{usd(candidate.cost)}/mo</strong>
            <p>{candidate.evidence.observation} {candidate.evidence.limitation} <a className="source-link" href={candidate.evidence.source}>Evidence</a> · <a className="source-link" href={candidate.model.pricingSource}>Rates</a></p>
          </li>)}
        </ul>}
        {line.warnings.length > 0 && <ul className="result-warnings">{line.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
        <details className="opt-advanced">
          <summary>Segments and applied rates <ChevronDown size={18} aria-hidden="true" /></summary>
          <div className="segments-list">
            {selected.segments.map((segment, index) => (
              <div key={index}>
                <p><strong>{segment.model.name}</strong> · {segment.mode === "sync" ? "Synchronous" : "Batch"} · {volume(segment.requests)} expected requests/mo</p>
                <p>{segment.tokens.uncached.toFixed()} standard input, {segment.tokens.read.toFixed()} cached read, {segment.tokens.write.toFixed()} cache write and {segment.tokens.output} output tokens per request.</p>
                <p>Input {"$"}{segment.rates.input}, output {"$"}{segment.rates.output}
                  {segment.cacheReadRate && <> · cache read {"$"}{segment.cacheReadRate}</>}
                  {segment.cacheWriteRate && <> · cache write {"$"}{segment.cacheWriteRate}</>} per 1M tokens · {usd(segment.cost)}/mo.</p>
                <p><a className="source-link" href={"source" in segment.rates && typeof segment.rates.source === "string" ? segment.rates.source : segment.model.pricingSource}>Price source</a>
                  {segment.cacheSource && <> · <a className="source-link" href={segment.cacheSource}>Cache rules</a></>}</p>
                <p className="opt-muted">{segment.model.terms}</p>
              </div>
            ))}
          </div>
        </details>
      </div>
    </details>
  );
}

export function OptimizationResults({ report, onBack }: { report: OptimizationReport; onBack?: () => void }) {
  const [meterline, setMeterline] = useState(false);
  const figures = [
    { label: "Current monthly", value: usd(report.current) },
    { label: "Optimized monthly", value: usd(report.optimized) },
    { label: "Monthly savings", value: usd(report.savings), positive: true },
    { label: "Annual potential", value: usd(report.annual), positive: true },
  ];
  return (
    <div className="report-stack">
      <div className="report-meta">
        {onBack ? <button className="action action--secondary" onClick={onBack}><ArrowLeft size={16} /> Edit workloads</button>
          : <Link href="/optimize" className="action action--secondary"><ArrowLeft size={16} /> Edit workloads</Link>}
        <p>Private preview · Pricing checked {catalog.checked} · {report.pricingVersion}</p>
      </div>
      <section aria-label="Estimated expenditure" className="report-metrics">
        {figures.map(figure => <div className={`opt-card metric${figure.positive ? " metric-positive" : ""}`} key={figure.label}>
          <h2>{figure.label}</h2><p className="financial-value">{figure.value}</p>
        </div>)}
      </section>
      <p role="status" className="opt-notice">
        {report.reduction === null ? "Reduction is undefined at zero current spend." : `${report.reduction.toFixed(1)}% estimated monthly reduction.`}
        {report.savings.isZero() ? " No evaluated plan improves your baseline." : report.savings.lt(50) ? " Public-rate savings are under $50/month." : ""}
        {" "}Validate the candidates on your production workload before switching.
      </p>
      <div className="report-charts"><SpendChart report={report} /><SavingsChart report={report} /></div>
      <p className="opt-muted">Annualized spend is {usd(report.annualCurrent)} current and {usd(report.annualOptimized)} optimized. Annual and ledger totals use unrounded estimates.</p>
      <section className={`opt-card meterline-card${report.savings.gt(1000) ? " meterline-highlight" : ""}`} aria-labelledby="meterline-heading">
        <div><p className="small-label">Illustrative committed capacity</p><h2 id="meterline-heading">Meterline scenario</h2>
          <p>{METERLINE_PERCENT}% applied once to optimized public-rate spend. Assignment assumption only.</p></div>
        <label><input type="checkbox" checked={meterline} onChange={event => setMeterline(event.target.checked)} /> Show hypothetical discount</label>
        {meterline && <dl><div><dt>Optimized before discount</dt><dd>{usd(report.optimized)}</dd></div>
          <div><dt>Additional savings / month</dt><dd>{usd(report.meterline)}</dd></div>
          <div><dt>Illustrative spend / month</dt><dd>{usd(report.withMeterline)}</dd></div></dl>}
      </section>
      <section className="report-stack" aria-labelledby="detail-heading">
        <div className="report-section-heading"><h2 id="detail-heading">Workload breakdown</h2><p>Per-line strategy, assumptions and provider sources.</p></div>
        {report.lines.map(line => <LineDetails key={line.line.id} line={line} />)}
      </section>
    </div>
  );
}
