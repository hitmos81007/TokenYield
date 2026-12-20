"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import type { OptimizationReport, Proposal } from "@/domain/engine/optimize";
import { presetNotes, presets, qualityChanged, type Preset } from "@/domain/engine/scenarios";
import { qualityLabels, requirements } from "@/domain/workload/workload";
import { usd } from "./format";

type NumericProposal = Exclude<keyof Proposal, "quality">;
const controls: { key: NumericProposal; label: string; min: number; max: number; availability?: "routing" | "cache" | "batch"; note: string }[] = [
  { key: "routed", label: "Routine requests routed", min: 0, max: 100, availability: "routing", note: "Requires a lower-position model with qualifying task evidence and a suitable current model." },
  { key: "hit", label: "Cache-hit rate", min: 0, max: 100, availability: "cache", note: "Requires known cache pricing and eligibility or observed hits on the current endpoint." },
  { key: "prefix", label: "Proposed repeated prefix", min: 0, max: 100, availability: "cache", note: "Shares must meet the provider’s minimum prefix and reuse conditions." },
  { key: "batch", label: "Proposed batch-eligible traffic", min: 0, max: 100, availability: "batch", note: "Requires a verified batch rate on an eligible model." },
  { key: "tokenVolume", label: "Replacement token volume", min: 50, max: 300, note: "100% retains the original token count for candidate models." },
];

function PercentageControl({ control, value, original, disabled, onChange }: {
  control: (typeof controls)[number]; value: number; original: number; disabled: boolean; onChange: (value: number) => void;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const id = `scenario-${control.key}`;
  return <div className="scenario-control">
    <label htmlFor={id}>{control.label} <small>· Original {original}%</small></label>
    <div>
      <input type="range" aria-label={`${control.label} slider`} aria-describedby={`${id}-help`} min={control.min} max={control.max}
        value={value} disabled={disabled} onChange={event => { setPending(null); onChange(Number(event.target.value)); }} />
      <input id={id} inputMode="numeric" maxLength={4} value={pending ?? value} disabled={disabled}
        aria-describedby={`${id}-help`} aria-invalid={pending !== null} onBlur={() => setPending(null)}
        onChange={event => {
          const raw = event.target.value;
          const input = Number(raw);
          if (/^\d+$/.test(raw) && input >= control.min && input <= control.max) {
            setPending(null);
            onChange(input);
          } else setPending(raw);
        }} /><span aria-hidden="true">%</span>
    </div>
    <small id={`${id}-help`}>{pending !== null ? `Enter a whole percentage from ${control.min} to ${control.max}.`
      : disabled ? `Unavailable under this scenario. ${control.note}` : control.note}</small>
  </div>;
}

export function ScenarioLab({ report, expected, preset, proposals, original, meterline, selectPreset, change, setMeterline }: {
  report: OptimizationReport; expected: OptimizationReport; preset: Preset; proposals: Proposal[]; original: Proposal[];
  meterline: boolean; selectPreset: (value: Preset) => void; change: (index: number, proposal: Proposal) => void;
  setMeterline: (enabled: boolean) => void;
}) {
  const [index, setIndex] = useState(0);
  const current = proposals[index];
  const initial = original[index];
  const line = report.lines[index];
  const changeInQuality = qualityChanged(initial, current);
  const relative = report.savings.minus(expected.savings);
  return <section id="scenario" className="opt-card scenario-card" aria-labelledby="scenario-title">
    <header>
      <span className="opt-title-icon"><SlidersHorizontal size={21} aria-hidden="true" /></span>
      <div><h2 id="scenario-title">Scenario laboratory</h2><p>Change proposed levers while keeping the accepted current bill fixed.</p></div>
      <button type="button" className="action action--secondary" onClick={() => selectPreset("expected")}><RotateCcw size={16} /> Reset assumptions</button>
    </header>
    <div className="entry-modes" role="group" aria-label="Scenario preset">
      {presets.map(item => <button type="button" aria-pressed={preset === item} key={item}
        onClick={() => selectPreset(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
    </div>
    <p className="opt-muted">{presetNotes[preset]} Presets express assumptions with no probability assigned.</p>
    <div className="scenario-layout">
    <div className="scenario-snapshot" aria-live="polite">
      <p>Accepted baseline <strong data-testid="frozen-baseline">{usd(report.current)}/mo</strong></p>
      <p>Original savings <strong>{usd(expected.savings)}/mo</strong></p>
      <p>Scenario spend <strong>{usd(report.optimized)}/mo</strong></p>
      <p>Scenario savings <strong>{usd(report.savings)}/mo</strong></p>
      <p>Scenario change <strong>{relative.gt(0) ? "+" : ""}{usd(relative)}/mo</strong></p>
      {meterline && <p>Illustrative Meterline spend <strong>{usd(report.withMeterline)}/mo</strong></p>}
    </div>
    <div className="scenario-fields">
      <div className="opt-field"><label htmlFor="scenario-workload">Workload to adjust</label>
        <select id="scenario-workload" value={index} onChange={event => setIndex(Number(event.target.value))}>
          {report.lines.map(({ line }, position) => <option key={line.id} value={position}>{line.name}</option>)}
        </select>
      </div>
      <div className="opt-field"><label htmlFor="scenario-quality">Proposed quality requirement</label>
        <select id="scenario-quality" value={current.quality} onChange={event => change(index, { ...current, quality: event.target.value as Proposal["quality"] })}>
          {requirements.map(value => <option key={value} value={value}>{qualityLabels[value]}</option>)}
        </select>
        <small>Original requirement: {qualityLabels[initial.quality]}.</small>
      </div>
      {controls.slice(0, 2).map(control => <PercentageControl key={`${index}-${control.key}`} control={control} value={current[control.key]} original={initial[control.key]}
        disabled={control.availability ? !line.availability[control.availability] : false}
        onChange={value => change(index, { ...current, [control.key]: value })} />)}
      <details className="opt-advanced scenario-advanced"><summary>Advanced scenario settings</summary>
      {controls.slice(2).map(control => <PercentageControl key={`${index}-${control.key}`} control={control} value={current[control.key]} original={initial[control.key]}
        disabled={control.availability ? !line.availability[control.availability] : false}
        onChange={value => change(index, { ...current, [control.key]: value })} />)}
      </details>
      <label className="scenario-toggle"><input type="checkbox" checked={meterline} onChange={event => setMeterline(event.target.checked)} /> Show hypothetical discount</label>
    </div>
    </div>
    {changeInQuality !== 0 && <p role="status" className="opt-notice">{changeInQuality < 0
      ? "This scenario relaxes the selected workload’s original quality requirement. Evaluate the trade-off explicitly."
      : "This scenario strengthens the selected workload’s original quality requirement."}</p>}
  </section>;
}
