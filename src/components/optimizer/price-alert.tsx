"use client";

import { useState, type FormEvent } from "react";
import { recordProductEvent } from "@/domain/analytics";

async function submit(path: string, body: object) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  return { ok: response.ok, sample: data.sample === true,
    message: typeof data.message === "string" ? data.message : "The request could not be completed." };
}

export function PriceAlertForm({ slug }: { slug: string }) {
  const [result, setResult] = useState({ ok: false, message: "" });
  const [pending, setPending] = useState(false);
  async function enroll(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setPending(true);
    try { setResult(await submit("/api/alerts", { slug, email: fields.get("email"), consent: fields.get("consent") === "on" })); }
    catch { setResult({ ok: false, message: "Could not reach TokenYield. Your original report is still available." }); }
    finally { setPending(false); }
  }
  return <details className="opt-advanced"><summary>Get price-change alerts</summary>
    <p>Receive an email if a verified catalog update changes this report’s estimated monthly savings by at least $1. Confirm through email and unsubscribe whenever you choose.</p>
    {!result.ok && <form onSubmit={enroll} className="report-form">
      <label className="opt-field">Email for price alerts<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
      <label className="report-consent"><input name="consent" type="checkbox" required /> I want price-change emails for this report, including a new sanitized link when an estimate changes.</label>
      <div><button className="action action--secondary" disabled={pending}>{pending ? "Requesting confirmation…" : "Request confirmation email"}</button></div>
    </form>}
    {result.message && <p className="opt-notice" role={result.ok ? "status" : "alert"}>{result.message}</p>}
  </details>;
}

export function ManageAlert({ action }: { action: "confirm" | "unsubscribe" }) {
  const [result, setResult] = useState({ ok: false, message: "" });
  const [pending, setPending] = useState(false);
  async function manage() {
    const token = window.location.hash.slice(1);
    if (!token) { setResult({ ok: false, message: "Open the full link from your price-alert email." }); return; }
    setPending(true);
    try {
      const response = await submit("/api/alerts/" + action, { token });
      setResult(response);
      if (response.ok) {
        window.history.replaceState(null, "", window.location.pathname);
        if (action === "confirm") recordProductEvent("price_alert_subscribed", response.sample);
      }
    } catch { setResult({ ok: false, message: "Could not reach TokenYield. Try this link again." }); }
    finally { setPending(false); }
  }
  return <>{!result.ok && <button type="button" className="action action--primary" onClick={manage} disabled={pending}>
      {pending ? "Saving…" : action === "confirm" ? "Confirm subscription" : "Unsubscribe"}
    </button>}{result.message && <p role={result.ok ? "status" : "alert"} className="opt-notice">{result.message}</p>}</>;
}
