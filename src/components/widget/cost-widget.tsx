"use client";

import { useState, useSyncExternalStore } from "react";
import { parseUsageAmounts } from "@/domain/pricing/explorer";
import { standardEstimate } from "@/domain/pricing/estimate";
import { providerIds, providerNames } from "@/domain/pricing/metadata";
import type { Catalog, Model } from "@/domain/pricing/schema";

const inputs = [["requests", "Monthly requests"], ["input", "Average input tokens"], ["output", "Average output tokens"]] as const;
const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const subscribe = () => () => undefined;
const clientReady = () => true;
const serverReady = () => false;

export function CostWidget({ catalog }: { catalog: Catalog }) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [provider, setProvider] = useState<Model["provider"]>("openai");
  const [modelId, setModelId] = useState("openai-luna");
  const [volume, setVolume] = useState({ requests: "10000", input: "1000", output: "300" });
  const models = catalog.models.filter(model => model.provider === provider && model.status === "active");
  const model = models.find(item => item.id === modelId) ?? models[0];
  const amounts = parseUsageAmounts(volume);
  const estimate = amounts && model ? standardEstimate(model, amounts) : null;
  const uncertain = estimate && !estimate.lower.eq(estimate.upper);
  return <section className="widget-card">
    <header><span>TokenYield</span><h1>What would this workload cost?</h1><p>Monthly estimate using public text API rates.</p></header>
    <div className="widget-fields" aria-busy={!ready}>
      <label>Provider<select aria-label="Provider" disabled={!ready} value={provider} onChange={event => setProvider(event.target.value as Model["provider"])}>
        {providerIds.map(id => <option key={id} value={id}>{providerNames[id]}</option>)}
      </select></label>
      <label>Model<select aria-label="Model" disabled={!ready} value={model?.id ?? ""} onChange={event => setModelId(event.target.value)}>
        {models.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {inputs.map(([key, label]) => <label key={key}>{label}<input inputMode="numeric" value={volume[key]} maxLength={10} disabled={!ready}
        onChange={event => setVolume({ ...volume, [key]: event.target.value })} /></label>)}
    </div>
    <div className="widget-estimate" aria-live="polite">
      <p>Estimated monthly spend</p>
      {estimate ? <><strong>{price.format(estimate.upper.toNumber())}</strong>
        {uncertain && <p>Documented rates differ. Estimated range {price.format(estimate.lower.toNumber())}–{price.format(estimate.upper.toNumber())}.</p>}</> :
        <p>{amounts ? "These token counts exceed the selected model’s limits." : "Enter whole numbers with at least one input token."}</p>}
    </div>
    <p className="widget-note">Standard text only. Excludes caching, batch discounts, and tool fees. Checked {model?.checked ?? catalog.checked} · {catalog.version}.</p>
    <a className="widget-link" href="/optimize" target="_blank" rel="noopener noreferrer">Open the full optimizer <span aria-hidden="true">↗</span></a>
  </section>;
}
