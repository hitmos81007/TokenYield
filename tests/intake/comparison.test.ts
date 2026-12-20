import { expect, it, vi } from "vitest";
import { compareAnswers } from "../../src/server/comparison/service";
import { ComparisonProviderError } from "../../src/server/comparison/provider";
import { comparisonReservation, geminiAnswer, geminiComparison } from "../../src/server/comparison/gemini";
import type { ComparisonModel } from "../../src/domain/comparison/contracts";

const origin = "https://example.org";
const payload = { current: "gemini-3.5-flash-lite", recommended: "gemini-3.1-flash-lite", prompt: "Return a brief greeting.", consent: true };
const request = (body: object = payload, from = origin) => new Request(origin, {
  method: "POST", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(body),
});
function fixture() {
  const answer = vi.fn(async (model: ComparisonModel) => ({ model, latencyMs: 1, text: "Synthetic",
    usage: { input: 5, output: 2, thinking: 1, cost: "0" } }));
  return { origin, secret: "x".repeat(32), ip: () => "192.0.2.1", answer, provider: { ...geminiComparison("mock-key"), answer },
    budget: { reserve: vi.fn().mockResolvedValue("reserved"), settle: vi.fn().mockResolvedValue(true) } };
}

it("rejects substitutions, missing consent, oversized prompts and cross-origin input before contacting either model", async () => {
  const config = fixture();
  for (const body of [{ ...payload, current: "gemini-4-hydrogen" }, { ...payload, consent: false },
    { ...payload, recommended: payload.current }, { ...payload, prompt: "x".repeat(801) }]) {
    expect((await compareAnswers(request(body), config)).status).toBe(400);
  }
  expect((await compareAnswers(request(payload, "https://elsewhere.test"), config)).status).toBe(403);
  expect(config.budget.reserve).not.toHaveBeenCalled();
  expect(config.answer).not.toHaveBeenCalled();
});

it("atomically requests one combined amount before both calls and holds it when one response is unknown", async () => {
  const config = fixture();
  config.answer.mockRejectedValueOnce(new Error("Timed out"));
  const response = await compareAnswers(request(), config);
  expect(comparisonReservation).toBe(841933);
  expect(config.budget.reserve).toHaveBeenCalledOnce();
  expect(config.budget.reserve.mock.calls[0][2]).toBe(comparisonReservation);
  expect(config.answer).toHaveBeenCalledTimes(2);
  expect(config.budget.reserve.mock.invocationCallOrder[0]).toBeLessThan(config.answer.mock.invocationCallOrder[0]);
  expect(config.budget.settle).toHaveBeenCalledWith(config.budget.reserve.mock.calls[0][0], null);
  expect(await response.json()).toMatchObject({ answers: [null, { model: payload.recommended, text: "Synthetic" }] });
});

it("makes no inference calls when disabled or a quota, budget or database fails", async () => {
  const config = fixture();
  expect((await compareAnswers(request(), null)).status).toBe(503);
  for (const status of ["budget_exhausted", "rate_limit"]) {
    config.budget.reserve.mockResolvedValueOnce(status);
    expect((await compareAnswers(request(), config)).status).toBe(429);
  }
  config.budget.reserve.mockRejectedValueOnce(new Error("Database unavailable"));
  expect((await compareAnswers(request(), config)).status).toBe(503);
  expect(config.answer).not.toHaveBeenCalled();
});

it("includes reported reasoning in the Standard rate and omits hidden thoughts from the user response", async () => {
  const transport = vi.fn(async () => Response.json({ usageMetadata: { promptTokenCount: 10, totalTokenCount: 18,
    candidatesTokenCount: 3, thoughtsTokenCount: 5 }, candidates: [{ finishReason: "STOP", content: { parts: [{ text: "hidden", thought: true }, { text: "answer" }] } }] }));
  const result = await geminiAnswer("mock-key", transport)("gemini-3.5-flash-lite", "test", AbortSignal.timeout(100));
  expect(result).toMatchObject({ text: "answer", usage: { input: 10, output: 3, thinking: 5, cost: "0.000023" } });
});

it("reports Gemini quota separately with retry information and retains ambiguous charges", async () => {
  const config = fixture();
  config.answer.mockRejectedValue(new ComparisonProviderError("provider_quota", 42));
  const response = await compareAnswers(request(), config);
  expect(response.status).toBe(429);
  expect(response.headers.get("Retry-After")).toBe("42");
  expect(await response.json()).toMatchObject({ code: "provider_quota" });
  expect(config.budget.settle).toHaveBeenCalledWith(expect.any(String), null);
});
