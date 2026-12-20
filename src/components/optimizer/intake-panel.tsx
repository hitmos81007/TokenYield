"use client";

import { ArrowRight, FileText, Pencil, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { catalog } from "@/domain/pricing/catalog";
import { basisLabels, draftFromExtraction, fallbackMessages, intakeExtractionSchema, intakeFallbackMessage, MAX_DESCRIPTION, type ExtractedLine, type IntakeResponse } from "@/domain/intake/schema";
import { validateDraft, type Draft } from "@/domain/workload/draft";
import { MAX_WORKLOADS } from "@/domain/workload/workload";
import { WorkloadFields } from "./workload-fields";
import { VoiceInput } from "./voice-input";

const example = "We run a support assistant on GPT-6.2 Sol with about 40,000 chats per month and a long system prompt. We also classify 200,000 tickets each night.";
const fieldNames: Record<string, string> = {
  name: "Name", provider: "Provider", modelId: "Model", requests: "Monthly requests", input: "Input tokens",
  output: "Output tokens", task: "Task", quality: "Quality", prefix: "Repeated prefix", batch: "Batch share",
  hit: "Cache-hit rate", routed: "Routing share", tokenVolume: "Token volume", retention: "Retention",
  existing: "Current billing", required: "Capabilities", observedHit: "Observed hits", allRoutine: "Routine traffic",
};

export function IntakePanel({ existingCount, manual, confirm }: {
  existingCount: number; manual: () => void; confirm: (drafts: Draft[], replace: boolean) => void;
}) {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState<{ extraction: ExtractedLine; line: Draft }[]>([]);
  const [validate, setValidate] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => controller.current?.abort(), []);

  function editDescription(value: string) {
    setDescription(value);
    setError("");
  }

  async function extract(event: FormEvent) {
    event.preventDefault();
    if (controller.current) return;
    if (!description.trim()) { setError(fallbackMessages.invalid_request); return; }
    const request = new AbortController();
    controller.current = request;
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }), signal: request.signal,
      });
      const data = await response.json().catch(() => null) as IntakeResponse | null;
      if (request.signal.aborted) return;
      if (!response.ok) {
        setError(data?.status === "fallback" ? intakeFallbackMessage(data.code, data.retryAfterSeconds) : fallbackMessages.unavailable);
        return;
      }
      const parsed = intakeExtractionSchema.safeParse({ outcome: "workloads", lines: data?.status === "ok" ? data.lines : undefined });
      if (!parsed.success) {
        console.warn("intake.invalid_output", "client_schema");
        setError(fallbackMessages.invalid_output);
        return;
      }
      setReviews(parsed.data.lines.map(extraction => ({ extraction, line: draftFromExtraction(extraction, crypto.randomUUID()) })));
      setDescription("");
      setValidate(false);
      requestAnimationFrame(() => reviewHeading.current?.focus());
    } catch {
      if (!request.signal.aborted) setError(fallbackMessages.unavailable);
    } finally {
      controller.current = null;
      setLoading(false);
    }
  }

  const checked = reviews.map(({ line }) => validateDraft(line));
  function save(replace: boolean) {
    setValidate(true);
    if (checked.some(item => !item.workload)) {
      requestAnimationFrame(() => {
        const first = document.querySelector<HTMLElement>(".intake-review [aria-invalid=true]");
        const details = first?.closest("details");
        if (details) details.open = true;
        first?.focus();
      });
      return;
    }
    confirm(reviews.map(({ line }) => line), replace);
  }

  if (reviews.length > 0) return <section className="intake-review report-stack" aria-labelledby="review-title">
    <div className="opt-card intake-card">
      <h2 id="review-title" ref={reviewHeading} tabIndex={-1}>Review extracted workloads</h2>
      <p>Edit the fields below and confirm them before TokenYield estimates costs. Advanced settings with no evidence start with editable manual defaults.</p>
      <div className="toolbar"><button type="button" className="action action--secondary" onClick={() => { setReviews([]); setConfirmation(false); }}>Start a new description</button>
        <button type="button" className="action action--secondary" onClick={manual}>Return to manual draft</button></div>
    </div>
    {reviews.map(({ extraction, line }, index) => <div key={line.id} className="report-stack">
      <div className="opt-card intake-provenance">
        <h3>Workload {index + 1} · Extraction evidence</h3>
        <ul>{Object.entries(extraction.fields).map(([key, cell]) =>
          <li key={key}><span>{fieldNames[key]}</span><span className={`provenance-chip ${cell.status}`}>{cell.status === "provided" ? "Provided by you" : cell.status === "inferred" ? "Inferred" : "Missing"}</span>
            {cell.basis && <small>{basisLabels[cell.basis]}</small>}</li>)}</ul>
        <details><summary>Advanced field provenance</summary><ul>{Object.entries(extraction.advanced).map(([key, cell]) =>
          <li key={key}><span>{fieldNames[key]}</span><span className={`provenance-chip ${cell.status}`}>{cell.status === "unknown" ? "Manual default" : cell.status}</span></li>)}</ul></details>
        {extraction.candidates.length > 0 && <div className="toolbar">
          {extraction.candidates.map(candidate => {
            const model = catalog.models.find(entry => entry.id === candidate);
            if (!model) return null;
            return <button className="action action--secondary" type="button" key={candidate} onClick={() => setReviews(items => items.map(item => item.line.id === line.id
              ? { ...item, line: { ...item.line, modelId: model.id, provider: model.provider } } : item))}>Choose {model.name} · {model.provider}</button>;
          })}
        </div>}
      </div>
      <WorkloadFields line={line} index={index} errors={validate ? checked[index].errors : {}}
        update={value => setReviews(items => items.map(item => item.line.id === value.id ? { ...item, line: value } : item))} />
    </div>)}
    <div className="opt-card intake-card">
      {validate && checked.some(item => !item.workload) && <p className="field-error" role="alert">Complete or correct the highlighted fields before confirming.</p>}
      {existingCount > 0 ? <div className="toolbar">
        <button className="action action--primary" type="button" disabled={existingCount + reviews.length > MAX_WORKLOADS} onClick={() => save(false)}>Add reviewed workloads <ArrowRight size={16} /></button>
        <button className="action action--secondary" type="button" onClick={() => setConfirmation(!confirmation)}>Replace existing draft</button>
      </div> : <button className="action action--primary" type="button" onClick={() => save(true)}>Use reviewed workloads <ArrowRight size={16} /></button>}
      {existingCount + reviews.length > MAX_WORKLOADS && <p>Adding would exceed the {MAX_WORKLOADS}-workload limit.</p>}
      {confirmation && <div className="opt-notice"><p>Replace your {existingCount} saved workload(s) with this review?</p>
        <button className="action action--secondary" type="button" onClick={() => save(true)}>Confirm replacement</button></div>}
    </div>
  </section>;

  return <section className="opt-card intake-card" aria-labelledby="intake-title">
    <div className="intake-heading"><span className="opt-title-icon"><Sparkles size={21} aria-hidden="true" /></span>
      <div><h2 id="intake-title">Describe your workload</h2><p>AI converts your description into editable fields. You review the details before any costs are calculated.</p></div></div>
    <form onSubmit={extract} className="report-stack">
      <div className="opt-field"><label htmlFor="intake-description">Workload description</label>
        <textarea id="intake-description" aria-describedby="intake-privacy intake-count" maxLength={MAX_DESCRIPTION}
          value={description} onChange={event => editDescription(event.target.value)} placeholder={example} rows={7} disabled={loading} />
        <div className="workspace-tools"><small id="intake-privacy">Use generic workload names. If available, extraction sends this text to Google Gemini. Leave out secrets, personal data and production prompts.</small>
          <small id="intake-count">{description.length.toLocaleString()} / {MAX_DESCRIPTION.toLocaleString()}</small></div>
      </div>
      <VoiceInput remaining={Math.max(0, MAX_DESCRIPTION - description.trimEnd().length - (description.trimEnd() ? 1 : 0))}
        disabled={loading} accept={text => editDescription([description.trimEnd(), text].filter(Boolean).join("\n").slice(0, MAX_DESCRIPTION))} />
      <div className="toolbar">
        <button type="submit" className="action action--primary" disabled={loading}>{loading ? "Extracting workloads…" : "Extract workloads"} <ArrowRight size={17} /></button>
        <button type="button" className="action action--secondary" disabled={loading} onClick={() => editDescription(example)}><FileText size={17} /> Try example description</button>
        {loading && <button type="button" className="action action--secondary" onClick={() => { controller.current?.abort(); setError("Extraction cancelled. Your existing manual draft is available."); }}>Cancel extraction</button>}
        <button type="button" className="action action--secondary" onClick={manual}><Pencil size={17} /> Continue manually</button>
      </div>
      {loading && <p role="status">Looking for models, usage and task details in your description.</p>}
      {error && <p className="opt-notice" role="alert">{error}</p>}
    </form>
  </section>;
}
