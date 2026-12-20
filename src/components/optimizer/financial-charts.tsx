"use client";

import { useState } from "react";
import { CostDecimal as D } from "@/domain/engine/baseline";
import { financialView } from "@/domain/engine/report-view";
import type { OptimizationReport } from "@/domain/engine/optimize";
import { usd } from "./format";
import { concise, percent, Scale, Waterfall } from "./waterfall";

type ChartView = ReturnType<typeof financialView>;
function SpendChart({ report }: { report: OptimizationReport }) {
  const [focus, setFocus] = useState("");
  const [individual, setIndividual] = useState(false);
  const lines = focus ? report.lines.filter(line => line.line.id === focus) : report.lines;
  const max = D.max(...report.lines.map(line => line.current));
  return <figure className="opt-card report-chart">
    <figcaption><p className="small-label">Workload economics</p><h2>Current vs. optimized</h2><p>Monthly expenditure · USD</p></figcaption>
    <div className="opt-field chart-filter"><label htmlFor="chart-workload">Compare workload</label>
      <select id="chart-workload" value={focus} onChange={event => setFocus(event.target.value)}>
        <option value="">All workloads</option>{report.lines.map(({ line }) => <option key={line.id} value={line.id}>{line.name}</option>)}
      </select></div>
    <label className="opt-field">Chart scale<select value={individual ? "individual" : "shared"} onChange={event => setIndividual(event.target.value === "individual")}>
      <option value="shared">Shared scale across workloads</option><option value="individual">Individual workload scale</option>
    </select></label>
    {individual ? <p className="opt-muted">Each row uses its own cost ceiling. Compare dollar labels across workloads.</p> : <Scale maximum={max} />}
    <ul className="grouped-bars">{lines.map(({ line, current, optimized, savings }) => {
      const ceiling = individual ? D.max(current, optimized) : max;
      return <li key={line.id}>
      <h3>{line.name}</h3>
      <div className="bar-row"><span>Current</span><span aria-hidden="true" className="report-track"><i style={{ width: `${percent(current, ceiling)}%` }} /></span><strong>{usd(current)}</strong></div>
      <div className="bar-row"><span>Optimized</span><span aria-hidden="true" className="report-track improved"><i style={{ width: `${percent(optimized, ceiling)}%` }} /></span><strong>{usd(optimized)}</strong></div>
      <small>Absolute savings {usd(savings)}</small>
    </li>;})}</ul>
  </figure>;
}

function CostComposition({ view }: { view: ChartView }) {
  const [basis, setBasis] = useState<"current" | "optimized">("current");
  const costs = basis === "current" ? view.currentComposition : view.optimizedComposition;
  const total = costs.reduce((sum, part) => sum.plus(part.cost), new D(0));
  return <figure className="opt-card report-chart">
    <figcaption><p className="small-label">Billing mix</p><h2>Cost composition</h2><p>Monthly spend by billed token type</p></figcaption>
    <div className="entry-modes" role="group" aria-label="Cost composition basis">
      {(["current", "optimized"] as const).map(item => <button type="button" key={item} aria-pressed={basis === item} onClick={() => setBasis(item)}>{item === "current" ? "Current" : "Optimized"}</button>)}
    </div>
    <div className="finance-composition" aria-hidden="true">{costs.map(part =>
      <span key={part.key} className={part.key} style={{ width: `${percent(part.cost, total)}%` }} />)}</div>
    <dl className="finance-legend">{costs.map(part => <div key={part.key}><dt><i aria-hidden="true" className={part.key} />{part.label}</dt><dd>{usd(part.cost)}</dd></div>)}
      <div className="finance-composition-total"><dt>Total</dt><dd>{usd(total)}</dd></div></dl>
    {total.isZero() && <p className="opt-muted">No billable activity in this view.</p>}
  </figure>;
}

function Trajectory({ points }: { points: ChartView["trajectory"] }) {
  const max = points[12].current;
  const x = (month: number) => 54 + month * 23;
  const y = (cost: InstanceType<typeof D>) => 133 - percent(cost, max) * 1.15;
  const coords = (key: "current" | "optimized") => points.map(point => `${x(point.month)},${y(point[key])}`).join(" ");
  return <figure className="opt-card report-chart">
    <figcaption><p className="small-label">Twelve-month view</p><h2>Annual cost trajectory</h2><p>Illustrative cumulative cost at constant usage and prices.</p></figcaption>
    <svg className="finance-trajectory" viewBox="0 0 352 158" aria-hidden="true">
      {(max.isZero() ? [new D(0)] : [max, max.div(2), new D(0)]).map((mark, index) => <g key={index}>
        <line x1="54" x2="330" y1={y(mark)} y2={y(mark)} className="trajectory-grid" />
        <text x="48" y={y(mark) + 4} textAnchor="end">{concise.format(mark.toNumber())}</text>
      </g>)}
      {[0, 3, 6, 9, 12].map(month => <text key={month} x={x(month)} y="151" textAnchor="middle">{month === 0 ? "Start" : `M${month}`}</text>)}
      <polyline points={coords("current")} className="trajectory-current" />
      <polyline points={coords("optimized")} className="trajectory-optimized" />
    </svg>
    <dl className="finance-legend"><div><dt>Current · dashed</dt><dd>{usd(points[12].current)}</dd></div>
      <div><dt>Optimized · solid</dt><dd>{usd(points[12].optimized)}</dd></div></dl>
    <details className="opt-advanced"><summary>Monthly trajectory values</summary><table className="report-table">
      <caption>Cumulative expenditure in USD</caption><thead><tr><th scope="col">Month</th><th scope="col">Current</th><th scope="col">Optimized</th></tr></thead>
      <tbody>{points.map(point => <tr key={point.month}><th scope="row">{point.month}</th><td>{usd(point.current)}</td><td>{usd(point.optimized)}</td></tr>)}</tbody>
    </table></details>
  </figure>;
}

export function FinancialCharts({ report, meterline }: { report: OptimizationReport; meterline: boolean }) {
  const view = financialView(report, meterline);
  return <section id="financial-diagnosis" className="report-stack">
    <div className="report-section-heading"><h2>Where the money goes</h2><p>Explore the selected scenario using a single reconciled cost ledger.</p></div>
    <div className="report-charts"><Waterfall rows={view.waterfall} /><SpendChart report={report} />
      <CostComposition view={view} /><Trajectory points={view.trajectory} /></div>
  </section>;
}
