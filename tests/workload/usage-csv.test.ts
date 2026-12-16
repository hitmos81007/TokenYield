import { describe, expect, it } from "vitest";
import { usd } from "../../src/components/optimizer/format";
import { validateDraft } from "../../src/domain/workload/draft";
import { CSV_MAX_BYTES, CSV_MAX_ROWS, detectUsageFormat, initialMapping, parseUsageCsv, prepareUsageImport, usageTemplate } from "../../src/domain/workload/usage-csv";

const openAi = "start_time,end_time,input_tokens,output_tokens,input_cached_tokens,input_audio_tokens,output_audio_tokens,num_model_requests,project_id,user_id,api_key_id,model,batch";
const day = "1730419200,1730505600,3000000,1000000,60000,0,0,4000,project-test,,key-synthetic,gpt-6.2-sol,false";
const second = "1730505600,1730592000,4500000,1500000,90000,0,0,6000,project-test,,key-synthetic,gpt-6.2-sol,false";

describe("Usage CSV import", () => {
  it("recognizes the documented OpenAI header set without guessing from one field", () => {
    expect(detectUsageFormat([" Model ", "NUM_MODEL_REQUESTS", "input tokens", "output_tokens"])).toBe("openai");
    expect(detectUsageFormat(["model", "num_model_requests", "output_tokens"])).toBe("generic");
    expect(detectUsageFormat(["model", "num_model_requests", "input_tokens", "output_tokens", "provider_id"])).toBe("generic");
  });
  it("reads the provider's flattened completion-usage fields without adding cached input twice", () => {
    const data = parseUsageCsv(`\ufeff${openAi}\r\n${day}\r\n${second}\r\n`);
    const imported = prepareUsageImport(data, initialMapping(data.headers), "openai");
    expect(imported.problems).toEqual([]);
    expect(imported.groups[0]).toMatchObject({ rows: [2, 3], rounded: false,
      line: { provider: "openai", modelId: "openai-sol", requests: "10000", input: "750", output: "250", task: "", quality: "" } });
    expect(JSON.stringify(imported)).not.toContain("project-test");
    expect(JSON.stringify(imported)).not.toContain("key-synthetic");
  });

  it("keeps separate named workloads, handles quoted cells and creates a manual-equivalent cost", () => {
    const data = parseUsageCsv(usageTemplate + 'openai,gpt-6.2-sol,"QA, ""nightly""",2,1501,501\n');
    const output = prepareUsageImport(data, initialMapping(data.headers), "generic");
    expect(output.problems).toEqual([]);
    expect(output.groups[1]).toMatchObject({ rounded: true, line: { name: 'QA, "nightly"', input: "751", output: "251" } });
    const line = { ...output.groups[0].line, task: "chat" as const, quality: "capable" as const };
    const manual = { ...line, name: "Manual workload", requests: "10000", input: "750", output: "250" };
    const computed = validateDraft(line);
    expect(computed.cost?.eq(validateDraft(manual).cost!)).toBe(true);
    expect(usd(computed.cost!)).toBe("$40.00");
  });

  it("reports exact duplicate rows and lets users keep them deliberately", () => {
    const data = parseUsageCsv(`${openAi}\n${day}\n${day}\n${second}`);
    const mapping = initialMapping(data.headers);
    expect(prepareUsageImport(data, mapping, "openai")).toMatchObject({ duplicates: 1, groups: [{ line: { requests: "10000" } }] });
    expect(prepareUsageImport(data, mapping, "openai", true)).toMatchObject({ duplicates: 1, groups: [{ line: { requests: "14000" } }] });
  });

  it("keeps unknown IDs unresolved and references malformed, non-text and negative rows", () => {
    const data = parseUsageCsv(`${openAi}\n${day.replace("gpt-6.2-sol", "unknown-model")}\n${second.replace("90000,0,0", "90000,9,0")}\n${day.replace("4000", "-1")}\nmissing,columns`);
    const output = prepareUsageImport(data, initialMapping(data.headers), "openai");
    expect(output.groups[0]).toMatchObject({ modelLabel: "unknown-model", line: { provider: "openai", modelId: "" } });
    expect(output.problems).toEqual([expect.stringMatching(/^Row 3: /), expect.stringMatching(/^Row 4: /), expect.stringMatching(/^Row 5: /)]);
  });

  it("blocks overlapping mappings and rejects malformed CSV and bounded inputs", () => {
    expect(() => parseUsageCsv('a,b\n"unfinished')).toThrow(/Row 2/);
    expect(() => parseUsageCsv('a,b\n"finished"x,ok')).toThrow(/Row 2/);
    expect(() => parseUsageCsv('a,b\nvalue,value', CSV_MAX_BYTES + 1)).toThrow(/256 KiB/);
    expect(() => parseUsageCsv("a,b\n" + "x,y\n".repeat(CSV_MAX_ROWS + 1))).toThrow(/1000 data rows/);
    const data = parseUsageCsv(usageTemplate);
    const mapping = initialMapping(data.headers);
    expect(prepareUsageImport(data, { ...mapping, model: mapping.requests }, "generic").problems[0]).toMatch(/different column/);
  });
});
