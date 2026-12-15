import { describe, expect, it } from "vitest";
import { billingFingerprint, blankLine, decodeDraft, encodeDraft, exampleLines, readDraft, validateDraft } from "../../src/domain/workload/draft";

describe("versioned local workload drafts", () => {
  it("flags a new current baseline only when accepted billing inputs change", () => {
    const drafted = validateDraft(exampleLines()[0]).workload!;
    expect(billingFingerprint([drafted])).toBe(billingFingerprint([{ ...drafted, hit: 30, prefix: 10, quality: "frontier" }]));
    expect(billingFingerprint([drafted])).not.toBe(billingFingerprint([{ ...drafted, requests: drafted.requests + 100 }]));
  });
  it("restores all inputs and all three synthetic example lines after a browser reload", () => {
    const lines = exampleLines();
    expect(decodeDraft(encodeDraft(lines)).lines).toEqual(lines);
    expect(lines.every(line => validateDraft(line).workload)).toBe(true);
  });

  it.each(["broken JSON", '{"version":0,"lines":[]}', "a".repeat(60001)])("recovers from a corrupt or incompatible draft", raw => {
    const result = decodeDraft(raw);
    expect(result.lines).toHaveLength(1);
    expect(result.warning).toContain("unreadable");
  });

  it("clears a stale model selection while retaining user workload assumptions", () => {
    const [line] = exampleLines();
    const restored = decodeDraft(encodeDraft([{ ...line, modelId: "retired" }]));
    expect(restored.lines[0]).toEqual({ ...line, modelId: "" });
    expect(restored.warning).toContain("unavailable");
  });

  it("rejects duplicates, oversized lists, extra data, and arrays outside the versioned envelope", () => {
    const line = blankLine("1", "Workload");
    expect(() => encodeDraft([line, line])).toThrow();
    expect(() => encodeDraft(Array.from({ length: 21 }, (_, index) => ({ ...line, id: String(index) })))).toThrow();
    expect(decodeDraft(JSON.stringify({ version: 1, lines: [{ ...line, rawPrompt: "synthetic" }] })).warning).toBeDefined();
    expect(decodeDraft(JSON.stringify([line])).warning).toBeDefined();
  });

  it("falls back if browser storage cannot be accessed", () => {
    expect(readDraft(() => { throw new Error("blocked"); }, "fixture").warning).toContain("storage is unavailable");
  });

  it("keeps blank values distinct from zero usage and rejects invalid context and percentages", () => {
    const [line] = exampleLines();
    expect(validateDraft({ ...line, requests: "" }).errors.requests).toContain("whole number");
    expect(validateDraft({ ...line, requests: "0" }).workload?.requests).toBe(0);
    expect(validateDraft({ ...line, input: "2000000" }).errors.modelId).toContain("cannot fit");
    expect(validateDraft({ ...line, batch: "101" }).errors.batch).toBeDefined();
  });
});
