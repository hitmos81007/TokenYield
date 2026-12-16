"use client";

import { ArrowRight, Plus, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { filterEndpoints, parseUsageAmounts, type ExplorerFilters } from "@/domain/pricing/explorer";
import { priceBandFor, providerIds, providerNames } from "@/domain/pricing/metadata";
import type { Catalog, Model } from "@/domain/pricing/schema";
import type { EvidenceIndex } from "@/domain/quality/evidence";
import { evidenceFor, evidenceType } from "@/domain/quality/eligibility";
import { modelFits, qualityLabels, requirements, taskLabels, tasks } from "@/domain/workload/rules";
import { usd } from "./format";

const pageSize = 6;
const emptyEvidence: EvidenceIndex = new Map();
type WorkloadTools = typeof import("@/domain/pricing/explorer-workload");

export function ModelExplorer({ catalog }: { catalog: Catalog }) {
  const [filters, setFilters] = useState<ExplorerFilters>({ search: "", provider: "", task: "", quality: "" });
  const [selected, setSelected] = useState<string[]>([]);
  const [usage, setUsage] = useState({ requests: "10000", input: "1000", output: "300" });
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(pageSize);
  const [evidence, setEvidence] = useState<EvidenceIndex>();
  const [workloadTools, setWorkloadTools] = useState<WorkloadTools>();
  const router = useRouter();
  const amounts = parseUsageAmounts(usage);
  const endpoints = filterEndpoints(catalog, evidence ?? emptyEvidence, filters);
  const showing = endpoints.slice(0, visible);
  const comparison = selected.flatMap(id => {
    const model = catalog.models.find(model => model.id === id);
    const range = model && amounts ? workloadTools?.standardEstimate(model, amounts) : null;
    return model ? [{ model, cost: range?.upper ?? null, lower: range?.lower }] : [];
  });
  const largest = comparison.reduce((max, item) => item.cost && item.cost.gt(max) ? item.cost.toNumber() : max, 0);
  function updateFilters(next: ExplorerFilters) {
    setFilters(next);
    setVisible(pageSize);
    if (next.task && !evidence) {
      setError("");
      void import("@/domain/quality/placements").then(module => setEvidence(module.qualityEvidence))
        .catch(() => setError("Task evidence could not load. Change the task to try again."));
    }
  }
  async function loadWorkloadTools() {
    if (workloadTools) return workloadTools;
    const tools = await import("@/domain/pricing/explorer-workload");
    setWorkloadTools(tools);
    return tools;
  }
  function toggle(id: string) {
    if (!selected.includes(id) && !workloadTools) {
      setError("");
      void loadWorkloadTools().catch(() => setError("The estimator could not load. Select a model again to retry."));
    }
    setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : previous.length < 3 ? [...previous, id] : previous);
  }
  async function transfer(model: Model) {
    if (!amounts || model.status !== "active" || !modelFits(model, amounts.input, amounts.output, [])) return;
    try {
      const tools = await loadWorkloadTools();
      window.sessionStorage.setItem(tools.EXPLORER_DRAFT_KEY, tools.encodeExplorerWorkload(model, amounts, filters.task, filters.quality, crypto.randomUUID()));
      router.push("/optimize");
    } catch {
      setError("Browser storage is unavailable. Open the builder and select this model manually.");
    }
  }
  return (
    <div className="explorer-stack">
      <section className="opt-card explorer-panel" aria-labelledby="sim-heading">
        <div className="report-section-heading"><h2 id="sim-heading">Compare monthly list prices</h2>
          <p>Set the same monthly traffic for up to three endpoints. These examples start at standard text rates.</p></div>
        <div className="opt-fields explorer-simulation-fields">
          {([{ key: "requests", label: "Monthly requests" }, { key: "input", label: "Average input tokens" }, { key: "output", label: "Average output tokens" }] as const)
            .map(({ key, label }) => <label key={key} className="opt-field">{label}
              <input value={usage[key]} inputMode="numeric" maxLength={10} onChange={event => setUsage({ ...usage, [key]: event.target.value })} />
            </label>)}
        </div>
        {!amounts && <p role="status" className="field-error">Enter whole numbers, with at least 1 input token and at most 2,000,000 tokens in either field.</p>}
        <p className="opt-muted" role="status">{comparison.length} of 3 models selected</p>
        {comparison.length > 0 && <ul className="explorer-comparison" aria-label="Monthly list-price comparison">
          {comparison.map(({ model, cost, lower }) => <li key={model.id}>
            <div className="explorer-bar-label"><strong>{model.name}</strong><span>{cost ? `${usd(cost)}/mo` : !workloadTools && !error ? "Loading estimate…" : "Estimate unavailable"}</span>
              <button type="button" className="opt-icon-action" onClick={() => toggle(model.id)} aria-label={`Remove ${model.name} from comparison`}><X size={17} aria-hidden="true" /></button></div>
            <div className="explorer-track" aria-hidden="true"><div style={{ width: `${cost && largest ? cost.toNumber() / largest * 100 : 0}%` }} /></div>
            {cost && lower && !lower.eq(cost) && <small>Published-rate range {usd(lower)}–{usd(cost)} per month.</small>}
            {!cost && amounts && workloadTools && <small>These tokens exceed the endpoint’s limits, or this endpoint is unavailable.</small>}
          </li>)}
        </ul>}
      </section>

      <section aria-labelledby="endpoints-heading">
        <div className="report-section-heading"><h2 id="endpoints-heading">Model endpoints</h2>
          <p>Catalog {catalog.version} · base prices checked {catalog.checked}</p></div>
        <div className="opt-card explorer-panel opt-fields explorer-filters">
          <label className="opt-field"><span><Search size={16} aria-hidden="true" /> Search models and providers</span>
            <input type="search" value={filters.search} onChange={event => updateFilters({ ...filters, search: event.target.value })} placeholder="Model name, API ID or provider" maxLength={80} /></label>
          <label className="opt-field">Provider<select value={filters.provider} onChange={event => updateFilters({ ...filters, provider: event.target.value as ExplorerFilters["provider"] })}>
            <option value="">All providers</option>{providerIds.map(id => <option key={id} value={id}>{providerNames[id]}</option>)}</select></label>
          <label className="opt-field">Task evidence<select value={filters.task} onChange={event => updateFilters({ ...filters, task: event.target.value as ExplorerFilters["task"], quality: event.target.value ? filters.quality : "" })}>
            <option value="">All tasks</option>{tasks.map(task => <option key={task} value={task}>{taskLabels[task]}</option>)}</select></label>
          <label className="opt-field">Minimum quality<select disabled={!filters.task} value={filters.quality} onChange={event => updateFilters({ ...filters, quality: event.target.value as ExplorerFilters["quality"] })}>
            <option value="">{filters.task ? "Any documented tier" : "Choose a task first"}</option>{requirements.map(quality => <option key={quality} value={quality}>{qualityLabels[quality]}</option>)}</select></label>
        </div>
        <p className="opt-muted explorer-count" role="status">{filters.task && !evidence && !error ? "Loading task evidence…" :
          `Showing ${showing.length} of ${endpoints.length} matching ${endpoints.length === 1 ? "endpoint" : "endpoints"}`}</p>
        {error && <p role="alert" className="opt-notice">{error}</p>}
        <div className="explorer-grid">
          {showing.map(model => {
            const band = priceBandFor(model, amounts?.input ?? 0);
            const record = filters.task && evidence && evidenceFor(evidence, model, filters.task);
            const inComparison = selected.includes(model.id);
            return <article key={model.id} className="opt-card explorer-panel">
              <div className="endpoint-title">
                <div><p className="small-label">{providerNames[model.provider]}</p><h3>{model.name}</h3><p className="opt-muted endpoint-id">{model.apiId}</p></div>
                <span className="endpoint-status">{model.status === "active" ? "Active" : "Deprecated"}</span>
              </div>
              <dl className="endpoint-rates">
                <div><dt>Input / 1M</dt><dd>${band.standard.input}</dd></div>
                <div><dt>Output / 1M</dt><dd>${band.standard.output}</dd></div>
                <div><dt>Context</dt><dd>{model.context.toLocaleString("en-US")}</dd></div>
              </dl>
              {model.longInput && <p className="opt-muted">Higher input band above {model.longInput.above.toLocaleString("en-US")} prompt tokens.</p>}
              {model.longInput?.alternate && amounts && amounts.input > model.longInput.above && <p className="opt-muted">
                Published output rates differ at this length. <a className="source-link" href={model.longInput.alternate.source}>Endpoint documentation</a>
                {" "}lists ${model.longInput.alternate.output} per million. The <a className="source-link" href={model.longInput.primarySource}>consolidated rate</a> above is used for the main estimate.
              </p>}
              <p className="opt-muted">Caching: {band.cache ? "Documented" : "No verified rate"} · Batch: {band.batch ? "Documented" : "No verified rate"}</p>
              {record && <div className="endpoint-evidence"><p><strong>{record.tier} · {evidenceType(record)}</strong> {record.routineOnly && "Routine traffic only."}</p>
                <p>{record.observation} {record.limitation}</p><a className="source-link" href={record.source}>Quality evidence</a></div>}
              <p className="opt-muted"><a className="source-link" href={model.pricingSource}>Official pricing</a> · <a className="source-link" href={model.availabilitySource}>Model availability</a> · checked {model.checked ?? catalog.checked}</p>
              <div className="toolbar endpoint-actions">
                <button type="button" className="action action--secondary" aria-pressed={inComparison} aria-label={`Compare ${model.name}`}
                  disabled={!inComparison && selected.length >= 3} onClick={() => toggle(model.id)}><Plus size={15} aria-hidden="true" />{inComparison ? "Selected" : "Compare"}</button>
                <button type="button" className="action action--secondary" disabled={!amounts || model.status !== "active" ||
                  !modelFits(model, amounts.input, amounts.output, [])} onClick={() => void transfer(model)}>
                  Use in builder <ArrowRight size={15} aria-hidden="true" /></button>
              </div>
            </article>;
          })}
        </div>
        {visible < endpoints.length && <button type="button" className="action action--secondary explorer-more"
          onClick={() => setVisible(visible + pageSize)}>Show more endpoints</button>}
        {endpoints.length === 0 && (!filters.task || evidence) && <div className="opt-card explorer-panel"><p>No matching endpoints. Adjust the search or task filters.</p>
          <button type="button" className="action action--secondary" onClick={() => updateFilters({ search: "", provider: "", task: "", quality: "" })}>Clear filters</button></div>}
      </section>
    </div>
  );
}
