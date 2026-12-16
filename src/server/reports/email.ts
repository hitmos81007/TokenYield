import { z } from "zod";
import { CostDecimal } from "../../domain/engine/baseline";
import type { PublicSnapshot } from "../../domain/reports/contracts";
import { usd } from "../../components/optimizer/format";
import { readBoundedJson } from "../intake/body";
import type { ProviderResult } from "./repository";

const providerReply = z.object({ messageId: z.string().max(100).regex(/^(?:<[\x21-\x3b\x3d\x3f\x41-\x7e]+@[A-Za-z0-9.-]+>|[\x21-\x3b\x3d\x3f\x41-\x7e]+@[A-Za-z0-9.-]+)$/) });
const providerError = z.object({ code: z.string() });
const money = (value: string) => usd(new CostDecimal(value));

export function reportEmail(snapshot: PublicSnapshot, url: URL) {
  const metrics = [
    ["Current monthly spend", money(snapshot.current)], ["Optimized monthly spend", money(snapshot.optimized)],
    ["Estimated monthly savings", money(snapshot.savings)], ["Estimated annual savings", money(snapshot.annual)],
  ];
  const privacy = "Anyone with the link can view the sanitized report. The report omits contact details and private workload names.";
  const assumptions = "Estimates use public rates and the supplied assumptions. Annual savings assume constant usage and rates. Meterline is fictional.";
  const text = ["TokenYield · Your optimization report", ...metrics.map(([label, value]) => `${label}: ${value}`), url.href, privacy, assumptions].join("\n\n");
  const safeUrl = url.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const html = `<main lang="en" style="font-family:Arial,sans-serif;color:#18181B;max-width:540px;margin:auto;padding:24px"><p style="color:#047857;font-weight:bold">TokenYield</p><h1>Your optimization report</h1><dl>${metrics.map(([label, value]) => `<dt>${label}</dt><dd style="font-weight:bold;margin:4px 0 16px">${value}</dd>`).join("")}</dl><p><a style="display:inline-block;background:#047857;color:white;border-radius:8px;padding:12px 18px" href="${safeUrl}">Open your report</a></p><p>${privacy}</p><p>${assumptions}</p></main>`;
  return { subject: "Your TokenYield optimization report", text, html };
}

export function brevoAdapter(config: { key: string; from: string }, transport = fetch) {
  const send = brevoTransport(config, transport);
  return (delivery: string, email: string, snapshot: PublicSnapshot, url: URL) => send(delivery, email, reportEmail(snapshot, url));
}

export function brevoTransport(config: { key: string; from: string }, transport = fetch) {
  return async (delivery: string, email: string, message: { subject: string; html?: string; text: string }): Promise<ProviderResult> => {
    try {
      const { subject, html, text } = message;
      const response = await transport("https://api.brevo.com/v3/smtp/email", {
        method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
        headers: { "api-key": config.key, Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { email: config.from, name: "TokenYield" }, to: [{ email }], subject,
          htmlContent: html, textContent: text,
          headers: { idempotencyKey: delivery },
        }),
      });
      if (!response.ok) {
        if (response.status === 400) {
          const body = providerError.safeParse(await readBoundedJson(response.body, 4096));
          // A duplicate key can indicate that Brevo already accepted the first request.
          if (body.success && body.data.code === "duplicate_parameter") return { state: "unknown", messageId: null };
        } else {
          void response.body?.cancel().catch(() => undefined);
        }
        const rejected = [400, 401, 403, 404, 422, 429].includes(response.status);
        return { state: rejected ? "failed" : "unknown", messageId: null };
      }
      const accepted = providerReply.parse(await readBoundedJson(response.body, 4096));
      return { state: "accepted", messageId: accepted.messageId };
    } catch {
      return { state: "unknown", messageId: null };
    }
  };
}
