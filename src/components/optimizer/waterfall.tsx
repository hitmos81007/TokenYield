import { CostDecimal as D } from "@/domain/engine/baseline";
import type { financialView } from "@/domain/engine/report-view";
import { usd } from "./format";

type Cost = InstanceType<typeof D>;
export const percent = (value: Cost, max: Cost) => max.isZero() ? 0 : value.div(max).mul(100).toNumber();
export const concise = new Intl.NumberFormat("en-US", { notation: "compact", currency: "USD", style: "currency", maximumFractionDigits: 1 });

export function Scale({ maximum }: { maximum: Cost }) {
  if (maximum.isZero()) return <p className="finance-scale">No spend in this scale</p>;
  return <div className="finance-scale" aria-hidden="true"><span>$0</span><span>{concise.format(maximum.div(2).toNumber())}</span><span>{concise.format(maximum.toNumber())}</span></div>;
}

const stageDetails: Record<string, string> = {
  current: "Estimated expenditure from accepted current billing assumptions.",
  substitution: "The cost change from full-model replacements. Workloads using mixed routing are attributed separately.",
  routing: "The cost change from moving only the eligible routine share while keeping the other requests on the original model.",
  cache: "The marginal change from supported cache reads and writes on the selected model placements.",
  batch: "The marginal change when eligible traffic uses verified batch rates, with cache interactions accounted for.",
  optimized: "Optimized expenditure after public-rate changes, before the fictional Meterline assumption.",
  commitment: "The assignment’s assumed 20% discount on optimized spend. This contribution is separate from public-rate savings.",
  withMeterline: "Illustrative final spend if the hypothetical committed-capacity assumption applies.",
};

export function Waterfall({ rows }: { rows: ReturnType<typeof financialView>["waterfall"] }) {
  const max = D.max(...rows.map(row => row.cost));
  return <figure className="opt-card report-chart">
    <figcaption><p className="small-label">Savings attribution</p><h2>Savings waterfall</h2><p>Signed changes in monthly spend · USD</p></figcaption>
    <Scale maximum={max} />
    <ol className="finance-waterfall">{rows.map(row => {
      const start = D.min(row.before, row.cost);
      const width = row.cost.minus(row.before).abs();
      const negative = row.savings.lt(0);
      return <li key={row.key}>
        <details>
          <summary><span>{row.label}</span><strong>{row.total ? usd(row.cost) : negative ? `+${usd(row.savings.abs())} spend` : row.savings.gt(0) ? `−${usd(row.savings)} spend` : "No change"}</strong></summary>
          <p>{stageDetails[row.key]} After this step: {usd(row.cost)}.</p>
        </details>
        <span aria-hidden="true" className={`finance-float ${row.total ? "total" : negative ? "increased" : "decreased"}`}>
          <i style={{ left: `${percent(start, max)}%`, width: `${percent(width, max)}%` }} />
        </span>
      </li>;
    })}</ol>
  </figure>;
}
