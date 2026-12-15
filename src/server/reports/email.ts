import { z } from "zod";
import { CostDecimal } from "../../domain/engine/baseline";
import type { PublicSnapshot } from "../../domain/reports/contracts";
import { usd } from "../../components/optimizer/format";
import { readBoundedJson } from "../intake/body";
import type { ProviderResult } from "./repository";

const providerReply = z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/) });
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

export function resendAdapter(config: { key: string; from: string }, transport = fetch) {
  return async (delivery: string, email: string, snapshot: PublicSnapshot, url: URL): Promise<ProviderResult> => {
    try {
      const response = await transport("https://api.resend.com/emails", {
        method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json", "Idempotency-Key": `tokenyield/${delivery}` },
        body: JSON.stringify({ from: `TokenYield <${config.from}>`, to: [email], ...reportEmail(snapshot, url) }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        const rejected = [400, 401, 403, 404, 422, 429].includes(response.status);
        return { state: rejected ? "failed" : "unknown", messageId: null };
      }
      const accepted = providerReply.parse(await readBoundedJson(response.body, 4096));
      return { state: "accepted", messageId: accepted.id };
    } catch {
      return { state: "unknown", messageId: null };
    }
  };
}
