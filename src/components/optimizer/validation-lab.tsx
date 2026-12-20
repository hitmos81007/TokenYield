"use client";

import { useEffect, useState, type FormEvent } from "react";
import { comparisonModels, MAX_COMPARISON_PROMPT, type ModelAnswer } from "@/domain/comparison/contracts";
import { recordProductEvent } from "@/domain/analytics";

type Pair = { id: string; name: string; current: string; recommended: string; sample: boolean };

export function ValidationLab({ workloads }: { workloads: Pair[] }) {
  const [selection, setSelection] = useState(workloads[0]?.id ?? "");
  const [prompt, setPrompt] = useState("");
  const [consent, setConsent] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [answers, setAnswers] = useState<(ModelAnswer | null)[] | null>(null);
  const [message, setMessage] = useState("");
  const selected = workloads.find(item => item.id === selection) ?? workloads[0];
  const identical = selected.current === selected.recommended;
  const exact = !identical && Object.hasOwn(comparisonModels, selected.current) && Object.hasOwn(comparisonModels, selected.recommended);
  useEffect(() => {
    void fetch("/api/comparison", { cache: "no-store" }).then(async response =>
      setAvailable(response.ok && (await response.json()).enabled === true)).catch(() => setAvailable(false));
  }, []);

  function clear() { setAnswers(null); setMessage(""); setConsent(false); }
  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !consent || !available || !exact) return;
    setPending(true);
    setAnswers(null);
    setMessage("");
    try {
      const response = await fetch("/api/comparison", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current: selected.current, recommended: selected.recommended, prompt, consent }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.message ?? "The comparison could not complete."); return; }
      setAnswers(result.answers);
      if (Array.isArray(result.failures) && result.failures.some((item: { code?: string } | null) => item?.code === "provider_quota")) {
        setMessage("Gemini’s quota prevented one answer. You can compare independently generated answers below.");
      } else if (result.answers.some((answer: ModelAnswer | null) => !answer?.text)) {
        setMessage("One endpoint did not return a usable answer. You can compare independently generated answers below.");
      }
      if (result.answers.every((answer: ModelAnswer | null) => answer?.text)) recordProductEvent("comparison_completed", selected.sample);
    } catch { setMessage("The request could not be completed. A timed-out call may still count against today’s limit."); }
    finally { setPending(false); setConsent(false); }
  }

  return <div className="report-stack">
    <label className="opt-field"><span id="validation-workload-label">Workload</span><select aria-labelledby="validation-workload-label"
      disabled={pending} value={selected.id} onChange={event => { setSelection(event.target.value); clear(); }}>
      {workloads.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    {selected && <dl className="public-cost"><div><dt>Current endpoint</dt><dd>{selected.current}</dd></div>
      <div><dt>Recommended endpoint</dt><dd>{selected.recommended}</dd></div></dl>}
    {identical && <p className="opt-notice">Both endpoints are identical. There is no model substitution to compare.</p>}
    {!identical && !exact && <p>This exact pair is unavailable for live comparison. Generate answers on the named endpoints independently, then paste them below.</p>}
    {exact && available === null && <p role="status">Checking live comparison availability…</p>}
    {exact && available === false && <p className="opt-notice">Live comparison is currently unavailable. You can compare independently generated answers below.</p>}
    {!identical && <ManualComparison key={`${selected.id}:${selected.current}:${selected.recommended}`} pair={selected} />}
    {available && exact && <form className="report-form" onSubmit={compare}>
      <label className="opt-field">Test prompt<textarea required maxLength={MAX_COMPARISON_PROMPT} rows={4} value={prompt} disabled={pending}
        onChange={event => { setPrompt(event.target.value); clear(); }} /></label>
      <p className="opt-muted">{prompt.length} / {MAX_COMPARISON_PROMPT} characters. Use synthetic or public text. Google may use free-tier prompts to improve its products. TokenYield keeps the prompt and answers in this page’s memory.</p>
      <label className="report-consent"><input type="checkbox" required checked={consent} disabled={pending}
        onChange={event => setConsent(event.target.checked)} /> I authorize sending this prompt to both named Gemini endpoints.</label>
      <div><button className="action action--primary" disabled={pending || !prompt.trim() || !consent}>{pending ? "Comparing answers…" : "Run comparison"}</button></div>
    </form>}
    {message && <p role="alert" className="opt-notice">{message}</p>}
    {answers && <><div className="validation-answers">
      {answers.map((answer, index) => <article className="opt-card report-chart" key={index}><h3>{answer ?
        comparisonModels[answer.model].name : index === 0 ? "First endpoint" : "Second endpoint"}</h3>
        <p className="validation-answer">{answer?.text ?? "No usable response. The request was not retried."}</p>
        {answer && <p>{answer.latencyMs.toLocaleString("en-US")} ms observed latency</p>}
        {answer?.usage ? <p>{answer.usage.input} input · {answer.usage.output} response · {answer.usage.thinking} thinking tokens.
          Estimated standard request cost ${answer.usage.cost}.</p> : <p>Reported usage unavailable.</p>}
      </article>)}</div>
      <label className="opt-field">Which answer better fits your task?<select defaultValue=""><option value="">Choose your assessment</option>
        <option>First answer</option><option>Second answer</option><option>Both fit</option><option>Neither fits</option>
      </select></label></>}
    <p className="opt-muted">One prompt cannot establish production quality equivalence. Evaluate representative cases, failure modes and latency before migrating.</p>
  </div>;
}

function ManualComparison({ pair }: { pair: Pair }) {
  return <details className="opt-advanced"><summary>Compare answers manually</summary>
    <p>Run the same representative prompt on both endpoints. Paste the answers to read side by side. These fields stay in this tab and never enter the report.</p>
    <div className="validation-answers">
      <label className="opt-field">Current answer · {pair.current}<textarea rows={7} maxLength={12000} /></label>
      <label className="opt-field">Recommended answer · {pair.recommended}<textarea rows={7} maxLength={12000} /></label>
    </div>
    <label className="opt-field">Which answer better fits your task?<select defaultValue=""><option value="">Choose your assessment</option>
      <option>Current answer</option><option>Recommended answer</option><option>Both fit</option><option>Neither fits</option>
    </select></label>
  </details>;
}
