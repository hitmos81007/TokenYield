"use client";

import { ChevronDown, Copy, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { catalog } from "@/domain/pricing/catalog";
import { capabilities, priceBandFor, providerIds, providerNames } from "@/domain/pricing/schema";
import { billingFromDraft, changeTask, type Draft, type NumericKey } from "@/domain/workload/draft";
import { qualityLabels, requirements, routingReason, taskLabels, tasks } from "@/domain/workload/workload";

function Field({ id, label, note, error, children }: {
  id: string; label: string; note?: string; error?: string; children: ReactNode;
}) {
  return (
    <div className="opt-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {(error || note) && <small id={`${id}-note`} className={error ? "field-error" : ""}>{error || note}</small>}
    </div>
  );
}

const capabilityLabels = { structured: "Structured outputs", tools: "Tool calling", vision: "Image input" };
const numericFields = [
  ["requests", "Requests per month", "Whole requests. Use 0 for inactive traffic."],
  ["input", "Input tokens per request", "Average billable prompt, including shared context."],
  ["output", "Output tokens per request", "Include billable reasoning tokens where applicable."],
  ["prefix", "Repeated input prefix (%)", "Share of input that is identical at the start of requests."],
  ["batch", "Batch-eligible requests (%)", "Share that can wait up to 24 hours."],
] as const;

export function WorkloadFields({ line, index, errors, update, duplicate, remove, canDuplicate }: {
  line: Draft; index: number; errors: Record<string, string>; update: (line: Draft) => void;
  duplicate?: () => void; remove?: () => void; canDuplicate?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [advancedVisited, setAdvancedVisited] = useState(false);
  const id = (key: string) => `${line.id}-${key}`;
  const billing = billingFromDraft(line);
  const patch = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    const currentBilling = line.existing === "list" ? line.currentBilling : billing;
    update({ ...line, currentBilling, [key]: value });
  };
  const labels = catalog.models.filter(model => model.provider === line.provider && model.status === "active");
  const filtered = labels.filter(model => model.id === line.modelId || `${model.name} ${model.apiId}`.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = labels.find(model => model.id === line.modelId);
  const currentCache = selected && priceBandFor(selected, Number(line.input)).cache;
  const showAdvanced = advancedVisited || Object.keys(errors).some(key =>
    key === "existing" || key === "hit" || key === "routed" || key === "tokenVolume" || key.startsWith("currentBilling"));
  const inputProps = (key: string, hasNote = false) => ({
    id: id(key), "aria-invalid": Boolean(errors[key]), "aria-describedby": (errors[key] || hasNote) ? `${id(key)}-note` : undefined,
  });
  const numeric = (key: NumericKey, label: string, note: string) => (
    <Field key={key} id={id(key)} label={label} note={note} error={errors[key]}>
      <input {...inputProps(key, true)} inputMode="numeric" value={line[key]} maxLength={18}
        onChange={event => patch(key, event.target.value)} placeholder={key === "requests" ? "100000" : key === "input" ? "2000" : key === "output" ? "400" : undefined} />
    </Field>
  );
  return (
    <section className="opt-card workload" aria-labelledby={id("heading")}>
      <header className="workload-head">
        <div><p className="small-label">Workload {index + 1}{line.sample && " · Example"}</p><h2 id={id("heading")}>{line.name.trim() || "Untitled workload"}</h2></div>
        <div className="toolbar">
          {duplicate && <button type="button" className="opt-icon-action" onClick={duplicate} disabled={!canDuplicate} aria-label={`Duplicate workload ${index + 1}`}><Copy size={17} /></button>}
          {remove && <button type="button" className="opt-icon-action" onClick={remove} aria-label={`Remove workload ${index + 1}`}><Trash2 size={17} /></button>}
        </div>
      </header>
      <div className="workload-body">
        <div className="opt-fields">
          <Field id={id("name")} label="Workload name" error={errors.name}>
            <input {...inputProps("name")} value={line.name} maxLength={64} onChange={event => patch("name", event.target.value)} />
          </Field>
          <Field id={id("provider")} label="Current provider" error={errors.provider}>
            <select {...inputProps("provider")} value={line.provider} onChange={event => {
              setQuery("");
              update({ ...line, provider: event.target.value as Draft["provider"], modelId: "", existing: "list", currentBilling: undefined });
            }}><option value="">Select a provider</option>{providerIds.map(provider => <option value={provider} key={provider}>{providerNames[provider]}</option>)}</select>
          </Field>
          <Field id={id("search")} label="Filter provider models">
            <input id={id("search")} type="search" placeholder="Search names or API IDs" value={query} maxLength={80}
              onChange={event => setQuery(event.target.value)} />
          </Field>
          <Field id={id("modelId")} label="Current model" error={errors.modelId}
            note={selected ? `${selected.apiId} · ${selected.context.toLocaleString("en-US")} context tokens` : undefined}>
            <select {...inputProps("modelId", Boolean(selected))} value={line.modelId} onChange={event => patch("modelId", event.target.value)}>
              <option value="">{filtered.length ? "Select a model" : "No matching models"}</option>
              {filtered.map(model => <option value={model.id} key={model.id}>{model.name}</option>)}
            </select>
          </Field>
          <Field id={id("task")} label="Task type" error={errors.task}>
            <select {...inputProps("task")} value={line.task} onChange={event => {
              const task = event.target.value as Draft["task"];
              if (task) update(changeTask(line, task));
              else patch("task", "");
            }}>
              <option value="">Select a task</option>
              {tasks.map(task => <option value={task} key={task}>{taskLabels[task]}</option>)}
            </select>
          </Field>
          <Field id={id("quality")} label="Quality requirement" error={errors.quality}>
            <select {...inputProps("quality")} value={line.quality} onChange={event => patch("quality", event.target.value as Draft["quality"])}>
              <option value="">Select a requirement</option>
              {requirements.map(quality => <option value={quality} key={quality}>{qualityLabels[quality]}</option>)}
            </select>
          </Field>
          {numericFields.map(([key, label, note]) => numeric(key, label, note))}
        </div>
        <details className="opt-advanced" onToggle={event => { if (event.currentTarget.open) setAdvancedVisited(true); }}>
          <summary>Advanced assumptions <ChevronDown size={18} aria-hidden="true" /></summary>
          {showAdvanced && <>
          <div className="opt-fields advanced-fields">
            {numeric("hit", "Expected cache-hit rate (%)", "Percentage of repeated-prefix accesses that actually hit the cache. Start at 0 without logs.")}
            {numeric("routed", "Easy requests routed (%)", line.task ? routingReason(line.task) : "Choose a task to see its routing assumption.")}
            {numeric("tokenVolume", "New model token volume (%)", "100 keeps token counts unchanged. Use 50–300 to model tokenizer or output differences.")}
            <Field id={id("retention")} label="Cache retention" note="Retention applies to explicit cache writes. Use a hit rate consistent with the reuse interval.">
              <select {...inputProps("retention", true)} value={line.retention}
                onChange={event => patch("retention", event.target.value as Draft["retention"])}>
                <option value="short">Short{currentCache?.type === "explicit" ? ` · ${currentCache.retention.short}` : ""}</option>
                <option value="long">Long{currentCache?.type === "explicit" ? ` · ${currentCache.retention.long}` : ""}</option>
              </select>
            </Field>
            <Field id={id("existing")} label="Already using" error={errors.existing} note="Choose the mode used today for a fair comparison.">
              <select {...inputProps("existing", true)} value={line.existing} onChange={event => {
                const existing = event.target.value as Draft["existing"];
                update({ ...line, existing, currentBilling: existing === "list" ? undefined : billing });
              }}>
                <option value="list">Standard list pricing</option><option value="cache">Caching at the entered hit rate</option>
                <option value="batch">Batch for the eligible share</option>
                <option value="cache-batch">Combined caching and batch</option>
              </select>
            </Field>
            <div className="opt-field">
              <label className="inline-check"><input checked={line.observedHit} type="checkbox"
                onChange={event => patch("observedHit", event.target.checked)} /> Cache hits confirmed in logs</label>
              <small>Required when the provider has no published prefix floor. Applies only to the current model.</small>
            </div>
            <div className="opt-field">
              <label className="inline-check"><input checked={line.allRoutine} type="checkbox"
                onChange={event => patch("allRoutine", event.target.checked)} /> All requests are routine</label>
              <small>Allow full replacement with evidence limited to well-defined requests.</small>
            </div>
            <fieldset className="opt-field"><legend>Required capabilities</legend>
              <div className="capabilities">
                {capabilities.map(capability => <label key={capability}>
                  <input type="checkbox" checked={line.required.includes(capability)}
                    onChange={event => patch("required", event.target.checked ? [...line.required, capability] : line.required.filter(value => value !== capability))} />
                  {capabilityLabels[capability]}
                </label>)}
              </div>
            </fieldset>
          </div>
          {line.existing !== "list" && <fieldset className="opt-fields advanced-fields">
            <legend>Current billing assumptions</legend>
            <p className="opt-muted">These describe what you pay today, independent of the proposed optimization.</p>
            {(["prefix", "hit", "batch"] as const).map((key) => {
              const field = `currentBilling.${key}`;
              const label = { prefix: "Current repeated prefix (%)", hit: "Current cache-hit rate (%)", batch: "Current batch share (%)" }[key];
              return <Field key={key} id={id(field)} label={label} error={errors[field]}>
                <input {...inputProps(field)} inputMode="numeric" maxLength={18} value={billing[key]}
                  onChange={event => patch("currentBilling", { ...billing, [key]: event.target.value })} />
              </Field>;
            })}
            <Field id={id("current-retention")} label="Current cache retention">
              <select id={id("current-retention")} value={billing.retention}
                onChange={event => patch("currentBilling", { ...billing, retention: event.target.value as Draft["retention"] })}>
                <option value="short">Short</option><option value="long">Long</option>
              </select>
            </Field>
            <label className="inline-check"><input type="checkbox" checked={billing.observedHit}
              onChange={event => patch("currentBilling", { ...billing, observedHit: event.target.checked })} /> Current cache hits confirmed</label>
          </fieldset>}
          </>}
        </details>
      </div>
    </section>
  );
}
