import { z } from "zod";
import { readBoundedJson } from "./body";
import type { BudgetRepository } from "./service";

export function supabaseBudget(config: {
  base: string; key: string; cap: number; dayLimit: number; ipLimit: number; comparison?: boolean; transcription?: boolean;
}, transport = fetch): BudgetRepository {
  async function rpc(name: "reserve_llm_intake" | "reserve_model_comparison" | "reserve_transcription" | "settle_llm_intake", body: object) {
    const response = await transport(new URL(`/rest/v1/rpc/${name}`, config.base), {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(3500),
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      throw new Error("Budget repository unavailable.");
    }
    return readBoundedJson(response.body, 1024);
  }

  return {
    async reserve(id, subject, maximum) {
      const endpoint = config.transcription ? "reserve_transcription" : config.comparison ? "reserve_model_comparison" : "reserve_llm_intake";
      const result = await rpc(endpoint, {
        p_id: id, p_subject: subject, p_max: maximum, ...(endpoint === "reserve_llm_intake" ? { p_cap: config.cap } : {}),
        p_day_limit: config.dayLimit, p_ip_limit: config.ipLimit,
      });
      return z.enum(["reserved", "rate_limit", "budget_exhausted"]).parse(result);
    },
    async settle(id, actual) {
      return z.boolean().parse(await rpc("settle_llm_intake", { p_id: id, p_actual: actual }));
    },
  };
}
