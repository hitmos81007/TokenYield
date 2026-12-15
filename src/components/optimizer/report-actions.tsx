import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { METERLINE_PERCENT, type OptimizationReport } from "@/domain/engine/optimize";
import { playbookFor, savingsBand } from "@/domain/engine/report-view";
import { usd } from "./format";

export function ConversionPanel({ report, meterline }: { report: OptimizationReport; meterline: boolean }) {
  const band = savingsBand(report.savings);
  return <section className={`opt-card meterline-card${band === "meterline" ? " meterline-highlight" : ""}`} aria-labelledby="meterline-heading">
    {band === "meterline" ? <div><p className="small-label">Committed capacity · assignment scenario</p><h2 id="meterline-heading">Explore Meterline’s fictional capacity offer</h2>
      <p>The assumed {METERLINE_PERCENT}% reduction adds <strong>{usd(report.meterline)}/month</strong> on top of public-rate savings. This is an illustrative offer.</p>
      <details className="opt-advanced"><summary>Meterline call-interest details</summary><p>Call-interest submission is unavailable in this preview. In the live workflow this option will let you request a conversation about committed API capacity.</p></details>
    </div> : band === "efficient" ? <div><p className="small-label">Savings assessment</p><h2 id="meterline-heading">Price-drop interest</h2>
      <p>The modeled opportunity is below $50/month. Your current setup is relatively efficient under these assumptions.</p>
      <details className="opt-advanced"><summary>Price-drop alert details</summary><p>Price-drop signup is unavailable in this preview. You can revisit your estimate when the public pricing catalog changes.</p></details>
    </div> : <div><p className="small-label">Private report</p><h2 id="meterline-heading">Save and share this analysis</h2>
      <p>This report is available in the current browser tab. Public sharing and email delivery are unavailable in this preview.</p></div>}
    {meterline && <dl><div><dt>Optimized before discount</dt><dd>{usd(report.optimized)}</dd></div>
      <div><dt>Additional savings / month</dt><dd>{usd(report.meterline)}</dd></div>
      <div><dt>Illustrative spend / month</dt><dd>{usd(report.withMeterline)}</dd></div></dl>}
  </section>;
}

export function Playbook({ report }: { report: OptimizationReport }) {
  const actions = playbookFor(report);
  return <section id="playbook" className="report-stack" aria-labelledby="playbook-title">
    <div className="report-section-heading"><h2 id="playbook-title">Implementation playbook</h2>
      <p>Validate model placement first, then price the cache and batch rules on the selected destinations.</p></div>
    {!actions.length && <div className="opt-card opt-placeholder">
      <CheckCircle2 size={24} aria-hidden="true" /><h3>Keep the current configuration</h3><p>No selected change reduces the accepted bill with these settings.</p>
    </div>}
    <ol className="playbook-list">{actions.map((action, index) =>
      <li key={action.key} className="opt-card playbook-step">
        <div className="playbook-order">{index + 1}</div>
        <div><h3>{action.title}</h3><p>Effort {action.effort.toLowerCase()} · Risk {action.risk.toLowerCase()}</p></div>
        <strong>{action.savings.lt(0) ? `Adds ${usd(action.savings.abs())}/mo` : `Saves ${usd(action.savings)}/mo`}</strong>
        <dl><div><dt>Before implementation</dt><dd>{action.prerequisite}</dd></div>
          <div><dt>How to validate</dt><dd>{action.validation}</dd></div></dl>
        <ul>{action.affected.map(line => <li key={line.id}><a className="source-link" href={line.source}>{line.name} · evidence <ArrowUpRight size={13} /></a>
          <span>{usd(line.savings)} marginal savings/mo</span></li>)}</ul>
      </li>)}</ol>
  </section>;
}
