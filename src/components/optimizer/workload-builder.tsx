"use client";

import { ArrowRight, FlaskConical, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { CostDecimal } from "@/domain/engine/decimal";
import { billingFingerprint, blankLine, DRAFT_KEY, encodeDraft, exampleLines, readDraft, REPORT_BASELINE_NOTE, REPORT_KEY, validateDraft, type Draft } from "@/domain/workload/draft";
import { MAX_WORKLOADS, type Workload } from "@/domain/workload/workload";
import { WorkloadFields } from "./workload-fields";
import { usd } from "./format";

const IntakePanel = dynamic(() => import("./intake-panel").then(module => module.IntakePanel), {
  loading: () => <p className="opt-card opt-placeholder" role="status">Loading description intake…</p>,
});
const OfflineResults = dynamic(() => import("./results").then(module => module.OfflineResults), {
  loading: () => <p className="opt-card opt-placeholder" role="status">Loading your analysis…</p>,
});

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

export function WorkloadBuilder() {
  return useSyncExternalStore(subscribe, client, server) ? <Builder /> : <p className="opt-card opt-placeholder">Loading your local workspace…</p>;
}

function Builder() {
  const router = useRouter();
  const [initial] = useState(() => readDraft(() => window.localStorage, DRAFT_KEY));
  const [lines, setLines] = useState(initial.lines);
  const [notice, setNotice] = useState(initial.warning);
  const [validate, setValidate] = useState(false);
  const [confirm, setConfirm] = useState<"reset" | "example" | null>(null);
  const [offlineLines, setOfflineLines] = useState<Workload[] | null>(null);
  const [mode, setMode] = useState<"manual" | "describe">("manual");
  const { checked, valid, estimates, total, hasDraft } = useMemo(() => {
    const checked = lines.map(validateDraft);
    const valid = checked.flatMap(({ workload }) => workload ? [workload] : []);
    const estimates = new Map(checked.flatMap(({ workload, cost }) => workload && cost ? [[workload.id, cost] as const] : []));
    const total = [...estimates.values()].reduce((sum, amount) => sum.plus(amount), new CostDecimal(0));
    const hasDraft = lines.length > 1 || encodeDraft(lines) !== encodeDraft([blankLine(lines[0].id, "Workload 1")]);
    return { checked, valid, estimates, total, hasDraft };
  }, [lines]);

  function update(next: Draft[]) {
    setLines(next);
    setNotice(undefined);
    try {
      window.localStorage.setItem(DRAFT_KEY, encodeDraft(next));
    } catch {
      setNotice("This browser could not save the draft. You can still calculate an estimate.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidate(true);
    if (valid.length !== lines.length) {
      const form = event.currentTarget;
      requestAnimationFrame(() => {
        const first = form.querySelector<HTMLElement>("[aria-invalid=true]");
        const disclosure = first?.closest("details");
        if (disclosure) disclosure.open = true;
        first?.focus();
      });
      return;
    }
    try {
      const storage = window.sessionStorage;
      const prior = readDraft(() => storage, REPORT_KEY).lines.flatMap(line => validateDraft(line).workload ?? []);
      const rebuilt = prior.length > 0 && billingFingerprint(prior) !== billingFingerprint(valid);
      storage.setItem(REPORT_KEY, encodeDraft(lines));
      storage.setItem(REPORT_BASELINE_NOTE, rebuilt ? "updated" : "original");
      router.push("/optimize/results");
    } catch {
      setOfflineLines(valid);
    }
  }

  if (offlineLines) return <OfflineResults lines={offlineLines} onBack={() => setOfflineLines(null)} />;

  return (
    <>
    <div className="entry-modes" role="group" aria-label="Workload entry mode">
      <button type="button" aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>Configure manually</button>
      <button type="button" aria-pressed={mode === "describe"} onClick={() => setMode("describe")}>Describe your workload</button>
    </div>
    {mode === "describe" ? <IntakePanel existingCount={hasDraft ? lines.length : 0} manual={() => setMode("manual")}
      confirm={(reviewed, replace) => {
        update(replace ? reviewed : [...lines, ...reviewed]);
        setValidate(false);
        setMode("manual");
      }} /> : <form className="opt-layout" onSubmit={submit} noValidate>
      <div className="workload-list">
        <div className="workspace-tools">
          <div><h2>Your workloads</h2><p>{lines.length} of {MAX_WORKLOADS} workloads</p></div>
          <div className="toolbar">
            <button type="button" className="action action--secondary" onClick={() => setConfirm("example")}><FlaskConical size={17} /> Load example</button>
            <button type="button" className="action action--secondary" onClick={() => setConfirm("reset")}>Reset</button>
          </div>
        </div>
        {confirm && <div className="opt-notice" role="status">
          <p>{confirm === "example" ? "Replace the draft with three synthetic workloads. Estimates use published rates." : "Clear every workload in your local draft?"}</p>
          <div className="toolbar">
            <button type="button" className="action action--primary" onClick={() => {
              update(confirm === "example" ? exampleLines() : [blankLine(crypto.randomUUID(), "Workload 1")]);
              setValidate(false);
              setConfirm(null);
            }}>{confirm === "example" ? "Replace with example" : "Clear draft"}</button>
            <button type="button" className="action action--secondary" onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        </div>}
        {notice && <p className="opt-notice" role="status">{notice}</p>}
        {lines.map((line, index) => (
          <WorkloadFields key={line.id} line={line} index={index}
            errors={validate ? checked[index].errors : Object.fromEntries(
              Object.entries(checked[index].errors).filter(([key]) => line[key as keyof Draft] !== ""),
            )}
            update={next => update(lines.map(item => item.id === next.id ? next : item))}
            canDuplicate={lines.length < MAX_WORKLOADS}
            duplicate={() => update([...lines.slice(0, index + 1), { ...line, id: crypto.randomUUID(), name: `${line.name.slice(0, 57)} copy` }, ...lines.slice(index + 1)])}
            remove={lines.length > 1 ? () => update(lines.filter(item => item.id !== line.id)) : undefined} />
        ))}
        <button className="action action--secondary add-workload" type="button" disabled={lines.length >= MAX_WORKLOADS}
          onClick={() => update([...lines, blankLine(crypto.randomUUID(), `Workload ${lines.length + 1}`)])}><Plus size={18} /> Add workload</button>
      </div>
      <aside className="opt-card spend-summary" aria-labelledby="estimate-heading">
        <p className="small-label">Live estimate · USD</p>
        <h2 id="estimate-heading">Current monthly spend</h2>
        <p className="summary-amount financial-value" data-testid="live-estimate">{valid.length > 0 ? usd(total) : "—"}</p>
        <p className="opt-muted">{valid.length === lines.length ? "Uses published rates and the current billing mode you selected." : `${valid.length} of ${lines.length} workloads ready. Complete every line to compare.`}</p>
        <ul className="summary-lines">
          {lines.map(line => <li key={line.id}><span>{line.name.trim() || "Untitled workload"}</span>
            <strong>{estimates.has(line.id) ? usd(estimates.get(line.id)!) : "Incomplete"}</strong></li>)}
        </ul>
        {validate && valid.length !== lines.length && <p className="field-error" role="alert">Review the highlighted workload fields.</p>}
        <button className="action action--primary optimize-button" type="submit">Calculate optimization <ArrowRight size={18} /></button>
        <p className="storage-note">Drafts stay in this browser. Use generic workload names.</p>
      </aside>
    </form>}
    </>
  );
}
