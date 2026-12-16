"use client";

import { Printer, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { OptimizationReport } from "@/domain/engine/optimize";
import { printView } from "@/domain/reports/print-view";
import { qualityLabels } from "@/domain/workload/workload";
import { usd } from "./format";

export function PrintReport({ report, meterline, scenario, checked, pricingNote, close }: {
  report: OptimizationReport; meterline: boolean; scenario: string; checked: string; pricingNote?: string; close: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  const view = printView(report, meterline);
  const largestSpend = view.current.gte(view.optimized) ? view.current : view.optimized;
  const largestLever = view.attribution.reduce((largest, row) => row.savings.abs().gt(largest) ? row.savings.abs() : largest, view.current.mul(0));
  const width = (value: typeof view.current, maximum: typeof view.current) => `${maximum.isZero() ? 0 : value.abs().div(maximum).mul(100).toNumber()}%`;

  return <section className="opt-card print-export" aria-labelledby="print-preview">
    <div className="print-controls">
      <div><h2 id="print-preview" ref={title} tabIndex={-1}>Private print preview</h2>
        <p>Choose your browser’s Save as PDF destination to keep a copy.</p></div>
      <div className="toolbar">
        <button type="button" className="action action--primary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Open print dialog</button>
        <button type="button" className="action action--secondary" onClick={close}><X size={16} aria-hidden="true" /> Close preview</button>
      </div>
    </div>
    <article className="print-report" aria-label="Printable optimization report">
      <header className="print-cover">
        <p className="small-label">TokenYield · Scenario report</p>
        <h2>LLM cost optimization</h2>
        <p className="print-context">{scenario} scenario · Prices checked {checked} · {view.pricingVersion}</p>
        <dl className="print-metrics">
          <div><dt>Current monthly</dt><dd>{usd(view.current)}</dd></div>
          <div><dt>Optimized monthly</dt><dd>{usd(view.optimized)}</dd></div>
          <div><dt>Monthly savings</dt><dd>{usd(view.savings)}</dd></div>
          <div><dt>Annual potential</dt><dd>{usd(view.annual)}</dd></div>
        </dl>
        <div className="print-spend-bars" aria-hidden="true">
          <div><span>Current</span><span className="print-track"><i style={{ width: width(view.current, largestSpend) }} /></span></div>
          <div><span>Optimized</span><span className="print-track"><i style={{ width: width(view.optimized, largestSpend) }} /></span></div>
        </div>
        <p>{view.reduction ? `${view.reduction.toFixed(1)}% estimated public-rate reduction.` : "Current spend is zero, so a percentage reduction is undefined."}</p>
        {view.meterline && <p>Fictional Meterline scenario: {usd(view.meterline.spend)} monthly spend with {usd(view.meterline.extraSavings)} in additional illustrative savings.</p>}
        {pricingNote && <p>{pricingNote}</p>}
      </header>
      <section aria-labelledby="print-workloads">
        <h3 id="print-workloads">Workload comparison</h3>
        <table>
          <thead><tr><th scope="col">Workload and selected strategy</th><th scope="col">Current</th><th scope="col">Optimized</th><th scope="col">Savings</th></tr></thead>
          <tbody>{view.workloads.map(line => <tr key={line.number}><th scope="row">Workload {line.number} · {line.task}
            <small>{line.currentModel} → {line.selectedModel} · {line.strategy}</small></th>
            <td>{usd(line.current)}</td><td>{usd(line.optimized)}</td><td>{usd(line.savings)}</td></tr>)}</tbody>
        </table>
      </section>
      <section aria-labelledby="print-attribution">
        <h3 id="print-attribution">Monthly savings attribution</h3>
        <table>
          <thead><tr><th scope="col">Lever in order</th><th scope="col">Marginal savings</th><th scope="col">Remaining spend</th></tr></thead>
          <tbody>{view.attribution.map(row => <tr key={row.key}><th scope="row">{row.label}</th>
            <td>{usd(row.savings)}<span className="print-track print-lever-bar" aria-hidden="true"><i
              className={row.savings.isNegative() ? "negative" : ""} style={{ width: width(row.savings, largestLever) }} /></span></td>
            <td>{usd(row.cost)}</td></tr>)}</tbody>
        </table>
      </section>
      <section aria-labelledby="print-evidence">
        <h3 id="print-evidence">Model evidence and assumptions</h3>
        {view.workloads.map(line => <div className="print-entry" key={line.number}>
          <h4>Workload {line.number} · {line.selectedModel}</h4>
          <p>{line.requests.toLocaleString("en-US")} requests/mo · {line.assumptions.input.toLocaleString("en-US")} input and {line.assumptions.output.toLocaleString("en-US")} output tokens/request.
            Current billing: {line.assumptions.currentMode}. Scenario: {qualityLabels[line.assumptions.quality]}, {line.assumptions.routed}% routine share, {line.assumptions.prefix}% repeated prefix, {line.assumptions.hit}% expected cache hit, {line.assumptions.batch}% batch eligible and {line.assumptions.tokenVolume}% replacement token volume.</p>
          {line.evidence && <p><strong>{line.evidence.label}.</strong> {line.evidence.observation} {line.evidence.limitation} <a href={line.evidence.source}>Evidence source</a>.</p>}
          <p><a href={line.pricing}>Official price source</a></p>
        </div>)}
      </section>
      <section aria-labelledby="print-roadmap">
        <h3 id="print-roadmap">Implementation roadmap</h3>
        {view.actions.length ? <ol>{view.actions.map(action => <li className="print-entry" key={action.key}>
          <strong>{action.title}</strong> · {usd(action.savings)}/mo · {action.workloads.map(number => `Workload ${number}`).join(", ")}
          <p>{action.prerequisite} {action.validation}</p>
        </li>)}</ol> : <p>No tested change reduces the accepted baseline.</p>}
      </section>
      <p className="print-note">Estimated from the selected scenario. Annual figures assume constant usage and rates. Pricing excludes negotiated rates and unsupported billing modes. Validate quality and latency on representative traffic before switching. Workload names are generic.</p>
    </article>
  </section>;
}
