"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useId, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Link2 } from "lucide-react";
import { recordProductEvent } from "@/domain/analytics";
import type { OptimizationReport, Proposal } from "@/domain/engine/optimize";
import { savingsBand } from "@/domain/engine/report-view";
import { QUALITY_VERSION, slugSchema, spendBands, type LeadIntent } from "@/domain/reports/contracts";
import { taskLabels, type Workload } from "@/domain/workload/workload";
import { usd } from "./format";
import { ShareLink } from "./share-link";

const PriceAlertForm = dynamic(() => import("./price-alert").then(module => module.PriceAlertForm));
type Availability = { publishing: boolean; email: boolean; priceAlerts?: boolean };
const unavailable = { publishing: false, email: false };

async function post(path: string, input: object) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "This request could not be completed.");
  return result;
}

export function PublishReport({ lines, proposals, meterline, report }: { lines: Workload[]; proposals: Proposal[]; meterline: boolean; report: OptimizationReport }) {
  const [open, setOpen] = useState(false);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [consent, setConsent] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [link, setLink] = useState<{ url: string; slug: string } | null>(null);
  const requestId = useRef("");
  const consentId = useId();
  const band = savingsBand(report.savings);
  const sample = lines.some(line => line.sample);

  function preview() {
    setOpen(true);
    void fetch("/api/reports", { cache: "no-store" }).then(async response => {
      const value = response.ok ? await response.json() : unavailable;
      setAvailability({ publishing: value.publishing === true, email: value.email === true, priceAlerts: value.priceAlerts === true });
    }).catch(() => setAvailability(unavailable));
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (publishing || !consent || !availability?.publishing) return;
    setPublishing(true);
    setMessage("");
    try {
      requestId.current ||= crypto.randomUUID();
      // Names and local identifiers never need to leave the browser.
      const payload = lines.map((line, index) => ({ ...line, id: `line-${index + 1}`, name: `Workload ${index + 1}` }));
      const result = await post("/api/reports", { lines: payload, assumptions: { proposals, meterline }, catalogVersion: report.pricingVersion,
        qualityVersion: QUALITY_VERSION, publishConsent: true, idempotencyKey: requestId.current });
      const slug = slugSchema.parse(result.slug);
      setLink({ slug, url: new URL(`/r/${slug}`, window.location.origin).href });
      recordProductEvent("report_published", sample);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create the share link. Try again.");
    } finally {
      setPublishing(false);
    }
  }

  return <section id="report-sharing" className="opt-card report-chart sharing-card" aria-labelledby="sharing-heading">
    <div className="report-section-heading"><p className="small-label"><Link2 size={16} aria-hidden="true" /> Sharing and follow-up</p>
      <h2 id="sharing-heading">Save this scenario</h2><p>Create a link to a fixed copy of these results. Your private draft stays in this browser.</p></div>
    {!open && <button type="button" className="action action--secondary" onClick={preview}>Preview public report</button>}
    {open && !link && <>
      <div className="public-preview"><h3>What the link will show</h3>
        <p><strong>{usd(report.savings)}/month</strong> in estimated public-rate savings.</p>
        <ul>{report.lines.map((line, index) => <li key={line.line.id}><strong>Workload {index + 1}</strong><span>{taskLabels[line.line.task]} · {line.model.name} · {line.line.requests.toLocaleString("en-US")} requests/mo</span></li>)}</ul>
      </div>
      <p>Anyone with the URL can view models, request and token volumes, assumptions, and savings. Workload names use generic labels. The page asks search engines to skip it. The link itself grants access.</p>
      {availability === null && <p role="status">Checking report availability…</p>}
      {availability && !availability.publishing && <p className="opt-notice" role="status">Publishing is unavailable here. You can continue using this private report.</p>}
      {availability?.publishing && <form className="report-form" onSubmit={publish}>
        <label className="report-consent" htmlFor={consentId}><input id={consentId} type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} required /> I agree to publish these sanitized results to anyone with the link.</label>
        <div className="report-form-actions"><button className="action action--primary" disabled={publishing || !consent}>{publishing ? "Creating link…" : "Publish and create link"}</button></div>
        {message && <p role="alert" className="opt-notice">{message}</p>}
      </form>}
    </>}
    {link && <><p className="opt-notice" role="status">Your shareable report is ready.</p>
      <ShareLink url={link.url} /><Link className="source-link" href={`/r/${link.slug}`}>Open shared report <ArrowUpRight size={16} /></Link>
      {availability?.priceAlerts && <PriceAlertForm slug={link.slug} />}
      <ReportLead slug={link.slug} emailEnabled={Boolean(availability?.email)} band={band} sample={sample} alertsEnabled={Boolean(availability?.priceAlerts)} />
    </>}
  </section>;
}

const intentLabels = {
  report_email: "Email me this report", call_interest: "Record Meterline call interest", price_drop_interest: "Record price-drop interest",
};

const leadMessages: Record<string, string> = {
  disabled: "Interest recorded for the assignment demonstration.",
  accepted: "The email provider accepted your report email. Inbox delivery is still pending confirmation.",
  delivered: "The email provider confirmed delivery.",
  pending: "The email request is pending. Your report link is ready above.",
  unknown: "Email status could not be confirmed. Use the report link above.",
  failed: "The provider declined this email. Use the report link above.",
  unchanged: "A matching request already exists. Your report link is ready above.",
};

function ReportLead({ slug, emailEnabled, band, sample, alertsEnabled }: { slug: string; emailEnabled: boolean;
  band: ReturnType<typeof savingsBand>; sample: boolean; alertsEnabled: boolean }) {
  const available: LeadIntent[] = [...(band === "meterline" ? ["call_interest" as const] : band === "efficient" && !alertsEnabled ? ["price_drop_interest" as const] : []),
    ...(emailEnabled ? ["report_email" as const] : [])];
  const [intent, setIntent] = useState(available[0]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const lastRequest = useRef({ fingerprint: "", key: "" });
  const measured = useRef(new Set<LeadIntent>());
  const fieldId = useId();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const optional = (name: string) => String(fields.get(name) ?? "").trim() || undefined;
    const values = { slug, intent, email: fields.get("email"), company: optional("company"), role: optional("role"), spendBand: optional("spendBand"), consent: fields.get("consent") === "on" };
    setPending(true);
    setMessage(null);
    try {
      const fingerprint = JSON.stringify(values);
      if (lastRequest.current.fingerprint !== fingerprint) lastRequest.current = { fingerprint, key: crypto.randomUUID() };
      const result = await post("/api/leads", { ...values, idempotencyKey: lastRequest.current.key });
      setMessage({ text: leadMessages[result.emailStatus] ?? "Request recorded.", error: false });
      if (result.status === "recorded" && result.emailStatus !== "unchanged" && !measured.current.has(intent)) {
        measured.current.add(intent);
        recordProductEvent(intent, sample);
      }
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Could not record your request.", error: true });
    } finally {
      setPending(false);
    }
  }

  return <div className="lead-panel">
    <h3>Optional follow-up</h3>
    {!emailEnabled && <p>Report email is unavailable here. The share link works without an email address.</p>}
    {available.length > 0 && <form className="report-form" onSubmit={submit}>
      <div className="opt-fields">
        <label className="opt-field">I’d like to<select value={intent} onChange={event => setIntent(event.target.value as LeadIntent)}>{available.map(value => <option value={value} key={value}>{intentLabels[value]}</option>)}</select></label>
        <label className="opt-field">Email address<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <label className="opt-field">Company (optional)<input name="company" autoComplete="organization" maxLength={100} /></label>
        <label className="opt-field">Role (optional)<input name="role" autoComplete="organization-title" maxLength={80} /></label>
        <label className="opt-field">Monthly LLM spend (optional)<select name="spendBand"><option value="">Prefer not to say</option>
          {spendBands.map((value, index) => <option key={value} value={value}>{["Under $100", "$100–$999", "$1,000–$9,999", "$10,000+"][index]}</option>)}</select></label>
      </div>
      {intent === "price_drop_interest" && <p>This records interest only. TokenYield does not monitor prices or send ongoing alerts.</p>}
      {intent === "call_interest" && <p>Meterline is fictional. This records interest and does not book a call.</p>}
      <label className="report-consent" htmlFor={fieldId}><input id={fieldId} name="consent" type="checkbox" required /> I agree to use these private contact details for this request. This does not subscribe me to marketing.</label>
      <div className="report-form-actions"><button className="action action--primary" disabled={pending}>{pending ? "Submitting…" : intentLabels[intent]}</button></div>
      {message && <p className="opt-notice" role={message.error ? "alert" : "status"}>{message.text}</p>}
    </form>}
  </div>;
}
