"use client";

import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { validateDraft, type Draft } from "@/domain/workload/draft";
import { CSV_MAX_BYTES, CSV_MAX_ROWS, csvFields, initialMapping, parseUsageCsv, prepareUsageImport, usageTemplate, type UsageFormat } from "@/domain/workload/usage-csv";
import { MAX_WORKLOADS } from "@/domain/workload/workload";
import { WorkloadFields } from "./workload-fields";

export function CsvImport({ existingCount, confirm }: { existingCount: number; confirm: (lines: Draft[], replace: boolean) => void }) {
  const [file, setFile] = useState<ReturnType<typeof parseUsageCsv>>();
  const [mapping, setMapping] = useState(initialMapping([]));
  const [format, setFormat] = useState<UsageFormat>("generic");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [duplicates, setDuplicates] = useState(false);
  const [lines, setLines] = useState<Draft[]>();
  const [month, setMonth] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const fileVersion = useRef(0);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const prepared = useMemo(() => file && prepareUsageImport(file, mapping, format, duplicates), [file, mapping, format, duplicates]);
  const validated = useMemo(() => lines?.map(validateDraft), [lines]);

  async function choose(next: File) {
    const version = ++fileVersion.current;
    setReading(true); setError(""); setLines(undefined); setFile(undefined); setFileName("");
    setMonth(false); setAttempted(false); setDuplicates(false);
    try {
      if (next.size > CSV_MAX_BYTES) throw new Error("Choose a CSV file no larger than 256 KiB.");
      const bytes = await next.arrayBuffer();
      if (version !== fileVersion.current) return;
      let content: string;
      try { content = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
      catch { throw new Error("Save the file as a UTF-8 CSV."); }
      const parsed = parseUsageCsv(content, next.size);
      setFile(parsed); setMapping(initialMapping(parsed.headers));
      setFormat(parsed.headers.includes("num_model_requests") && !parsed.headers.includes("provider") ? "openai" : "generic");
      setFileName(next.name);
    } catch (cause) {
      if (version === fileVersion.current) setError(cause instanceof Error ? cause.message : "This file could not be read.");
    } finally {
      if (version === fileVersion.current) setReading(false);
    }
  }

  function apply(replace: boolean) {
    setAttempted(true);
    if (!lines || !month || validated?.some(item => !item.workload) || (!replace && existingCount + lines.length > MAX_WORKLOADS)) return;
    confirm(lines, replace);
  }

  return (
    <section aria-labelledby="csv-heading" className="opt-card csv-panel">
      <div className="report-section-heading">
        <h2 id="csv-heading"><FileSpreadsheet size={23} aria-hidden="true" /> Import usage CSV</h2>
        <p>Use a month of OpenAI text activity grouped by model, or the TokenYield template. Your CSV stays in this browser.</p>
      </div>
      <div className="csv-file">
        <div className="opt-field">
          <label htmlFor="usage-file"><Upload size={16} aria-hidden="true" /> Choose a usage CSV</label>
          <input id="usage-file" type="file" accept=".csv,text/csv" onChange={event => {
            const next = event.currentTarget.files?.[0];
            if (next) void choose(next);
          }} aria-describedby="usage-file-limits" />
          <small id="usage-file-limits">UTF-8 · 256 KiB · {CSV_MAX_ROWS.toLocaleString("en-US")} data rows maximum</small>
        </div>
        <a className="action action--secondary" download="tokenyield-usage-template.csv"
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(usageTemplate)}`}><Download size={16} aria-hidden="true" /> Download template</a>
      </div>
      <p className="opt-muted csv-source"><a className="source-link" href="https://help.openai.com/en/articles/20001072-exporting-monthly-usage-details-from-the-api-usage-dashboard">OpenAI export instructions</a>
        {" · "}Use activity data with request, input and output totals.</p>
      {reading && <p role="status" className="opt-notice">Reading the file…</p>}
      {error && <p role="alert" className="field-error">{error}</p>}
      {file && <p className="opt-muted csv-filename">{fileName} · {file.rows.length} data {file.rows.length === 1 ? "row" : "rows"}</p>}
      {file && !lines && <div className="csv-step">
        <h3>Map the columns</h3>
        <div className="opt-fields">
          <div className="opt-field"><label htmlFor="csv-format">Source format</label>
            <select id="csv-format" value={format} onChange={event => setFormat(event.target.value as UsageFormat)}>
              <option value="generic">TokenYield or mapped CSV</option>
              <option value="openai">OpenAI text activity</option>
            </select></div>
          {(Object.keys(csvFields) as (keyof typeof csvFields)[]).map(field =>
            <div key={field} className="opt-field"><label htmlFor={`csv-${field}`}>{csvFields[field]}</label>
              <select id={`csv-${field}`} value={mapping[field]} onChange={event => setMapping({ ...mapping, [field]: Number(event.target.value) })}>
                <option value={-1}>Select a column</option>
                {file.headers.map((label, index) => <option key={index} value={index}>{label || "Unnamed column"} · {index + 1}</option>)}
              </select></div>)}
        </div>
        {prepared?.duplicates ? <label className="inline-check"><input type="checkbox" checked={duplicates} onChange={event => setDuplicates(event.target.checked)} />
          Keep {prepared.duplicates} identical {prepared.duplicates === 1 ? "row" : "rows"} as separate usage</label> : null}
        {prepared?.inactive ? <p className="opt-muted">{prepared.inactive} zero-usage {prepared.inactive === 1 ? "row skipped" : "rows skipped"}.</p> : null}
        {prepared?.problems.length ? <div role="status" className="csv-errors"><h4>Correct these rows or adjust column mapping</h4>
          <ul>{prepared.problems.slice(0, 12).map((message, index) => <li key={index}>{message}</li>)}</ul>
          {prepared.problems.length > 12 && <p>{prepared.problems.length - 12} more issues in this file.</p>}
        </div> : null}
        <button type="button" className="action action--primary" disabled={!prepared?.groups.length || prepared.problems.length > 0}
          onClick={() => {
            setLines(prepared?.groups.map(group => ({ ...group.line, id: crypto.randomUUID() })));
            requestAnimationFrame(() => reviewHeading.current?.focus());
          }}>Review imported workloads</button>
      </div>}
      {lines && prepared && <div className="csv-step">
        <h3 ref={reviewHeading} tabIndex={-1}>Review imported workloads</h3>
        <p className="opt-muted">TokenYield combines matching models and workload names. Choose the task and quality for each workload. The draft starts at standard rates with no assumed caching or batch use.</p>
        {prepared.duplicates > 0 && !duplicates && <p className="opt-muted">{prepared.duplicates} identical {prepared.duplicates === 1 ? "row excluded" : "rows excluded"}.</p>}
        {prepared.groups.some(group => group.rounded) && <p className="opt-muted">Average tokens are rounded to the nearest whole token to match manual entry.</p>}
        <button type="button" className="action action--secondary" onClick={() => { setLines(undefined); setAttempted(false); }}>Back to column mapping</button>
        <div className="workload-list">
          {lines.map((line, index) => {
            const group = prepared.groups[index];
            return <details className="csv-review-line" key={line.id} open>
              <summary>{line.name || "Imported workload"} · {group.rows.length} source {group.rows.length === 1 ? "row" : "rows"}</summary>
              <p className="opt-muted">First source row {group.rows[0]}{!group.line.modelId && <> · Unresolved model: <strong>{group.modelLabel}</strong>. Choose a current endpoint below.</>}</p>
              <WorkloadFields line={line} index={index} errors={attempted ? validated?.[index].errors ?? {} : {}}
                update={edited => setLines(lines.map((item, position) => position === index ? edited : item))} />
            </details>;
          })}
        </div>
        <label className="inline-check"><input type="checkbox" checked={month} onChange={event => setMonth(event.target.checked)} />
          Use these request totals for one representative month</label>
        {attempted && (!month || validated?.some(item => !item.workload)) &&
          <p role="alert" className="field-error">Complete the highlighted fields and confirm the monthly totals.</p>}
        {existingCount + lines.length > MAX_WORKLOADS && <p className="opt-muted">Adding these would exceed the {MAX_WORKLOADS}-workload limit. Replace the draft or import a smaller file.</p>}
        <div className="toolbar">
          {(!existingCount || existingCount + lines.length <= MAX_WORKLOADS) &&
            <button type="button" className="action action--primary" onClick={() => apply(!existingCount)}>{existingCount ? "Add to existing draft" : "Use reviewed workloads"}</button>}
          {existingCount > 0 && <button type="button" className="action action--secondary" onClick={() => apply(true)}>Replace existing draft</button>}
        </div>
      </div>}
    </section>
  );
}
