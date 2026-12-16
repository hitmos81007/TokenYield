"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronDown, Printer } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { recordProductEvent, REPORT_EVENT_PENDING_KEY } from "@/domain/analytics";
import { catalog } from "@/domain/pricing/catalog";
import { pricingSensitivity } from "@/domain/pricing/uncertainty";
import { providerNames } from "@/domain/pricing/schema";
import { qualityEvidence } from "@/domain/quality/placements";
import { acceptWorkloads, type OptimizationReport } from "@/domain/engine/optimize";
import { evidenceType } from "@/domain/engine/report-view";
import { presetProposals, type Preset } from "@/domain/engine/scenarios";
import { priceBandFor } from "@/domain/pricing/schema";
import { readDraft, REPORT_BASELINE_NOTE, REPORT_KEY, validateDraft } from "@/domain/workload/draft";
import { routingReason, taskLabels, type Workload } from "@/domain/workload/workload";
import { usd, volume } from "./format";
import { FinancialCharts } from "./financial-charts";
import { ScenarioLab } from "./scenario-lab";
import { ConversionPanel, Playbook } from "./report-actions";
import { PublishReport } from "./publish-report";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;
const PrintReport = dynamic(() => import("./print-report").then(module => module.PrintReport), {
  loading: () => <p className="opt-notice" role="status">Preparing print preview…</p>,
});

function SavedResults() {
  const [saved] = useState(() => {
    try {
      const draft = readDraft(() => window.sessionStorage, REPORT_KEY);
      const lines = draft.lines.flatMap(line => validateDraft(line).workload ?? []);
      return lines.length === draft.lines.length ? {
        analysis: acceptWorkloads(lines, catalog, qualityEvidence),
        rebuilt: window.sessionStorage.getItem(REPORT_BASELINE_NOTE) === "updated",
      } : null;
    } catch {
      return null;
    }
  });
  return saved ? <OptimizationResults analysis={saved.analysis} rebuilt={saved.rebuilt} /> : <section className="opt-card opt-placeholder">
    <h2>No report in this tab yet</h2><p>Configure your workloads and calculate an optimization estimate.</p>
    <Link className="action action--primary" href="/optimize">Open workload builder</Link>
  </section>;
}

export function ResultsLoader() {
  return useSyncExternalStore(subscribe, client, server) ? <SavedResults /> : <p className="opt-card opt-placeholder">Loading your analysis…</p>;
}

export function OfflineResults({ lines, onBack }: { lines: Workload[]; onBack: () => void }) {
  const analysis = useMemo(() => acceptWorkloads(lines, catalog, qualityEvidence), [lines]);
  return <OptimizationResults analysis={analysis} onBack={onBack} />;
}

type Line = OptimizationReport["lines"][number];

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
        {line.selectedEvidence && <p className="opt-muted"><strong>{evidenceType(line.selectedEvidence)}.</strong> {line.selectedEvidence.observation} {line.selectedEvidence.limitation} <a className="source-link" href={line.selectedEvidence.source}>Quality source</a></p>}
        <div className="report-table-wrapper">
          <table className="report-table">
            <caption>Monthly savings ledger</caption>
            <thead><tr><th scope="col">Step</th><th scope="col">Spend</th><th scope="col">Marginal savings</th></tr></thead>
            <tbody>
              <tr><th scope="row">Current</th><td>{usd(line.current)}</td><td>—</td></tr>
              {line.steps.map(step => <tr key={step.key}><th scope="row">{step.label}</th><td>{usd(step.cost)}</td><td>{usd(step.savings)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <h4>Ranked full-model alternatives</h4>
        {line.alternatives.length > 0 && <ul className="alternate-models">
          {line.alternatives.map(candidate => {
            const rate = priceBandFor(candidate.model, candidate.placement.input).standard;
            return <li key={candidate.model.id}>
            <div><strong>{candidate.model.name}</strong><span>{providerNames[candidate.model.provider]} · {candidate.evidence.tier}</span></div>
            <strong>{usd(candidate.cost)}/mo</strong>
            <p>Standard per million: input {"$"}{rate.input}, output {"$"}{rate.output} · {candidate.model.context.toLocaleString("en-US")} context tokens.</p>
            <p><strong>{evidenceType(candidate.evidence)}.</strong> {candidate.evidence.observation} {candidate.evidence.limitation} <a className="source-link" href={candidate.evidence.source}>Evidence</a> · <a className="source-link" href={candidate.model.pricingSource}>Rates</a></p>
          </li>;})}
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

const ValidationLab = dynamic(() => import("./validation-lab").then(module => module.ValidationLab), {
  loading: () => <p role="status">Loading model validation…</p>,
});

function OptimizationResults({ analysis, rebuilt, onBack }: { analysis: ReturnType<typeof acceptWorkloads>; rebuilt?: boolean; onBack?: () => void }) {
  const [meterline, setMeterline] = useState(false);
  const [preset, setPreset] = useState<Preset>("expected");
  const [proposals, setProposals] = useState(analysis.original);
  const [printing, setPrinting] = useState(false);
  const [validation, setValidation] = useState(false);
  const printButton = useRef<HTMLButtonElement>(null);
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const sample = analysis.workloads.some(line => line.sample);
    if (onBack) { recordProductEvent("report_generated", sample); return; }
    try {
      const storage = window.sessionStorage;
      if (storage.getItem(REPORT_EVENT_PENDING_KEY) === "1") {
        storage.removeItem(REPORT_EVENT_PENDING_KEY);
        recordProductEvent("report_generated", sample);
      }
    } catch { /* Calculations remain available without analytics. */ }
  }, [analysis.workloads, onBack]);
  const expected = useMemo(() => analysis.evaluate(), [analysis]);
  const report = useMemo(() => preset === "expected" ? expected : analysis.evaluate(proposals), [analysis, expected, preset, proposals]);
  const pricingRange = useMemo(() => pricingSensitivity(analysis.workloads, proposals, report, catalog, qualityEvidence),
    [analysis.workloads, proposals, report]);
  const changedQuality = proposals.filter((proposal, index) => proposal.quality !== analysis.original[index].quality).length;
  function choosePreset(value: Preset) {
    setPreset(value);
    if (value !== "custom") setProposals(presetProposals(analysis.original, value));
    if (value === "expected") setMeterline(false);
  }
  const figures = [
    { label: "Current monthly", value: usd(report.current) },
    { label: "Optimized monthly", value: usd(report.optimized) },
    { label: "Monthly savings", value: usd(report.savings), positive: true },
    { label: "Annual potential", value: usd(report.annual), positive: true },
  ];
  return (
    <div className="report-stack">
      <div className="report-meta">
        <div className="toolbar">
          {onBack ? <button className="action action--secondary" onClick={onBack}><ArrowLeft size={16} /> Edit workloads</button>
            : <Link href="/optimize" className="action action--secondary"><ArrowLeft size={16} /> Edit workloads</Link>}
          <button type="button" ref={printButton} className="action action--secondary" aria-expanded={printing} onClick={() => setPrinting(!printing)}>
            <Printer size={16} aria-hidden="true" /> Print or save PDF
          </button>
        </div>
        <p>Private preview · {report.lines.length} {report.lines.length === 1 ? "workload" : "workloads"} · Pricing checked {catalog.checked} · {report.pricingVersion}</p>
      </div>
      <section aria-label="Estimated expenditure" className="report-metrics">
        {figures.map(figure => <div className={`opt-card metric${figure.positive ? " metric-positive" : ""}`} key={figure.label}>
          <h2>{figure.label}</h2><p className="financial-value">{figure.value}</p>
        </div>)}
      </section>
      {pricingRange && <aside className="opt-notice" aria-label="Pricing uncertainty"><strong>OpenAI long-context pricing is disputed.</strong>{" "}
        Main estimates use the higher documented rates. At these volumes, monthly current spend is {usd(pricingRange.current.low)}–{usd(pricingRange.current.high)},
        optimized spend is {usd(pricingRange.optimized.low)}–{usd(pricingRange.optimized.high)}, and savings are {usd(pricingRange.savings.low)}–{usd(pricingRange.savings.high)}.
        A higher current tariff can raise estimated savings. Confirm billing before making a migration decision.{" "}
        <a className="source-link" href="https://developers.openai.com/api/docs/pricing">OpenAI pricing sources</a>
      </aside>}
      <p role="status" className="opt-notice">
        {rebuilt && "New baseline calculated from the edited workload or current billing setup. "}
        {report.reduction === null ? "Reduction is undefined at zero current spend." : `${report.reduction.toFixed(1)}% estimated monthly reduction.`}
        {report.savings.isZero() ? " No evaluated plan improves your baseline." : report.savings.lt(50) ? " Public-rate savings are under $50/month." : ""}
        {" "}Validate the candidates on your production workload before switching.
        {changedQuality > 0 && ` Proposed quality changed for ${changedQuality} ${changedQuality === 1 ? "workload" : "workloads"}.`}
      </p>
      <nav className="report-jumps" aria-label="Report sections">
        <a href="#financial-diagnosis">Financial diagnosis</a><a href="#scenario">Scenario lab</a>
        <a href="#detail-heading">Workload breakdown</a><a href="#playbook">Playbook</a><a href="#report-sharing">Share and email</a>
      </nav>
      {printing && <PrintReport report={report} meterline={meterline} scenario={preset[0].toUpperCase() + preset.slice(1)}
        pricingNote={pricingRange ? `OpenAI’s published rates differ. Estimated monthly savings across the documented rates are ${usd(pricingRange.savings.low)}–${usd(pricingRange.savings.high)}.` : undefined}
        checked={catalog.checked} close={() => { setPrinting(false); printButton.current?.focus(); }} />}
      <ConversionPanel report={report} meterline={meterline} />
      <PublishReport key={JSON.stringify([proposals, meterline])} lines={analysis.workloads} proposals={proposals} meterline={meterline} report={report} />
      <FinancialCharts report={report} meterline={meterline} />
      <ScenarioLab report={report} expected={expected} proposals={proposals} original={analysis.original} preset={preset}
        meterline={meterline} setMeterline={setMeterline} selectPreset={choosePreset}
        change={(index, proposal) => {
          setPreset("custom");
          setProposals(values => values.map((value, position) => position === index ? proposal : value));
        }} />
      <section className="report-stack" aria-labelledby="detail-heading">
        <div className="report-section-heading"><h2 id="detail-heading">Workload breakdown</h2><p>Per-line strategy, assumptions and provider sources.</p></div>
        {report.lines.map(line => <LineDetails key={line.line.id} line={line} />)}
      </section>
      <Playbook report={report} />
      <section className="opt-card report-chart" aria-labelledby="model-validation-heading">
        <h2 id="model-validation-heading">Validate model answers</h2>
        <p>Compare model responses before acting on a recommendation. Live tests require an exact supported pair or an explicitly separate experiment.</p>
        <div><button type="button" className="action action--secondary" aria-expanded={validation}
          onClick={() => setValidation(!validation)}>{validation ? "Close validation lab" : "Open validation lab"}</button></div>
        {validation && <ValidationLab workloads={report.lines.map(({ line, model, selected }) => ({
          id: line.id, name: line.name, current: model.apiId, recommended: selected.target.apiId, sample: line.sample,
        }))} />}
      </section>
      <section className="opt-card report-chart" aria-labelledby="report-methodology"><h2 id="report-methodology">Evidence and methodology</h2>
        <p>The accepted baseline preserves your current billing assumptions. Edit the builder and calculate again to establish a new baseline. Prices and usage are held constant in annual projections. Calculations exclude negotiated pricing and unsupported modes.</p>
        <p>Ledger and annual figures use unrounded estimates. Model evidence guides validation and does not establish production equivalence.</p>
        <details className="opt-advanced"><summary>Calculation rules <ChevronDown size={18} aria-hidden="true" /></summary>
          <p>For each traffic segment, multiply monthly requests by per-request billable tokens and the applicable provider rates. Cache reads, writes and ordinary input are separate token classes. Only eligible traffic is priced at batch rates. The selected model and routing mix determine which provider rules apply.</p>
        </details>
        <p><Link className="source-link" href="/#methodology">How TokenYield evaluates changes</Link></p>
      </section>
    </div>
  );
}
