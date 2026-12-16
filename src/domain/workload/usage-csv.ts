import { catalog } from "../pricing/catalog";
import { providerIds, providerNames } from "../pricing/schema";
import { blankLine } from "./draft";
import { MAX_WORKLOADS } from "./workload";

export const CSV_MAX_BYTES = 256 * 1024;
export const CSV_MAX_ROWS = 1000;
const MAX_COLUMNS = 64;
const MAX_CELL_LENGTH = 2048;

export const csvFields = {
  model: "Model", requests: "Total requests", input: "Total input tokens", output: "Total output tokens",
  provider: "Provider (optional)", name: "Workload name (optional)",
} as const;
type Field = keyof typeof csvFields;
type Mapping = Record<Field, number>;
const requiredFields = ["model", "requests", "input", "output"] as const;

type CsvRow = { row: number; cells: string[] };
type CsvFile = { headers: string[]; rows: CsvRow[] };
export type UsageFormat = "openai" | "generic";

export function detectUsageFormat(headers: readonly string[]): UsageFormat {
  const fields = headers.map(normalize);
  return ["model", "num_model_requests", "input_tokens", "output_tokens"].every(field => fields.includes(field)) &&
    !fields.includes("provider") && !fields.includes("provider_id") ? "openai" : "generic";
}

// All values in this bundled template are literals, never user-entered cells.
export const usageTemplate = "provider,model,workload_name,requests,input_tokens,output_tokens\r\nopenai,gpt-6.2-sol,Support chat,10000,7500000,2500000\r\n";

export function parseUsageCsv(source: string, bytes = new TextEncoder().encode(source).length): CsvFile {
  if (bytes > CSV_MAX_BYTES || source.length > CSV_MAX_BYTES) throw new Error("Choose a CSV file no larger than 256 KiB.");
  const data = source.replace(/^\uFEFF/, "");
  if (data.includes("\0") || data.includes("\uFFFD")) throw new Error("Save the file as a UTF-8 CSV.");
  const records: CsvRow[] = [];
  let state: "open" | "quoted" | "closed" = "open";
  let cells: string[] = [];
  let cell = "";
  let line = 1;
  let start = 1;

  const finishCell = () => {
    if (cells.length === MAX_COLUMNS) throw new Error(`Row ${start}: use at most ${MAX_COLUMNS} columns.`);
    cells.push(cell);
    cell = "";
    state = "open";
  };
  const finishRecord = () => {
    finishCell();
    if (cells.some(value => value.trim())) {
      if (records.length > CSV_MAX_ROWS) throw new Error(`Use at most ${CSV_MAX_ROWS} data rows.`);
      records.push({ row: start, cells });
    }
    cells = [];
  };

  for (let i = 0; i < data.length; i++) {
    const char = data[i];
    const newline = char === "\n" || char === "\r";
    if (state === "quoted") {
      if (char === '"' && data[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') state = "closed";
      else { cell += char; if (char === "\n" || (char === "\r" && data[i + 1] !== "\n")) line++; }
    } else if (char === ",") finishCell();
    else if (newline) {
      finishRecord();
      if (char === "\r" && data[i + 1] === "\n") i++;
      line++;
      start = line;
    } else if (state === "closed") throw new Error(`Row ${start}: unexpected text after a closing quote.`);
    else if (char === '"') {
      if (cell !== "") throw new Error(`Row ${start}: enclose quoted fields from the first character.`);
      state = "quoted";
    } else cell += char;
    if (cell.length > MAX_CELL_LENGTH) throw new Error(`Row ${start}: a field exceeds ${MAX_CELL_LENGTH} characters.`);
  }
  if (state === "quoted") throw new Error(`Row ${start}: an open quote reaches the end of the file.`);
  if (cell || cells.length || state === "closed") finishRecord();
  if (records.length < 2) throw new Error("Include a column header and at least one data row.");
  const [header, ...rows] = records;
  return { headers: header.cells.map(value => value.trim()), rows };
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/[\s-]+/g, "_");
const aliases: Record<Field, readonly string[]> = {
  model: ["model", "model_id", "model_name"],
  requests: ["num_model_requests", "model_requests", "requests", "request_count", "total_requests", "requests_per_month"],
  input: ["input_tokens", "total_input_tokens", "input_token_count", "prompt_tokens"],
  output: ["output_tokens", "total_output_tokens", "output_token_count", "completion_tokens"],
  provider: ["provider", "provider_id"],
  name: ["workload_name", "workload"],
};

export function initialMapping(headers: string[]): Mapping {
  const normalized = headers.map(normalize);
  const field = (key: Field) => {
    for (const alias of aliases[key]) {
      const index = normalized.indexOf(alias);
      if (index !== -1 && index === normalized.lastIndexOf(alias)) return index;
    }
    return -1;
  };
  return { model: field("model"), requests: field("requests"), input: field("input"), output: field("output"), provider: field("provider"), name: field("name") };
}

const maxRequests = 1_000_000_000n;
const maxTokens = 2_000_000n;
const counts = /^\d{1,16}$/;
const providerId = (value: string) => providerIds.find(id => normalize(id) === normalize(value) || normalize(providerNames[id]) === normalize(value));
const active = catalog.models.filter(model => model.status === "active");
const average = (total: bigint, requests: bigint) => (total + requests / 2n) / requests;
const modalityColumns = ["input_audio_tokens", "output_audio_tokens", "input_image_tokens", "output_image_tokens"];

export function prepareUsageImport(file: CsvFile, mapping: Mapping, format: UsageFormat, includeDuplicates = false) {
  const problems: string[] = [];
  const chosen = Object.values(mapping).filter(index => index >= 0);
  const groups = new Map<string, {
    rows: number[]; name: string; modelLabel: string; provider: ReturnType<typeof providerId>;
    modelId: string; requests: bigint; input: bigint; output: bigint;
  }>();
  let duplicates = 0;
  let inactive = 0;
  if (requiredFields.some(key => mapping[key] < 0 || mapping[key] >= file.headers.length) || new Set(chosen).size !== chosen.length) {
    return { groups: [], problems: ["Map each required field to a different column."], duplicates, inactive };
  }

  const fingerprint = new Set<string>();
  const modalities = file.headers.map(normalize).flatMap((key, index) => modalityColumns.includes(key) ? [index] : []);
  for (const row of file.rows) {
    const error = (message: string) => problems.push(`Row ${row.row}: ${message}`);
    if (row.cells.length !== file.headers.length) { error("Column count does not match the header."); continue; }
    const value = (key: Field) => row.cells[mapping[key]]?.trim() ?? "";
    const modelLabel = value("model");
    const name = value("name");
    const sourceProvider = value("provider");
    const provider = format === "openai" ? "openai" : providerId(sourceProvider);
    if ((sourceProvider && !providerId(sourceProvider)) || (format === "openai" && sourceProvider && providerId(sourceProvider) !== "openai")) {
      error("Choose a supported provider or correct its source column."); continue;
    }
    if (!modelLabel || modelLabel.length > 80 || name.length > 64) { error("Check the model identifier and the 64-character workload name limit."); continue; }
    if (modalities.some(index => row.cells[index].trim() && !/^0+$/.test(row.cells[index].trim()))) {
      error("Import text-only usage. This row has image or audio tokens."); continue;
    }
    const values = [value("requests"), value("input"), value("output")];
    if (values.some(item => !counts.test(item))) { error("Requests and token totals must be nonnegative whole numbers."); continue; }
    const [requests, input, output] = values.map(BigInt);
    if (requests === 0n) {
      if (input || output) error("Token totals with zero requests cannot be averaged.");
      else inactive++;
      continue;
    }
    const identity = JSON.stringify(row.cells.map(cell => cell.trim()));
    if (fingerprint.has(identity)) {
      duplicates++;
      if (!includeDuplicates) continue;
    }
    fingerprint.add(identity);
    const matched = active.filter(model => (!provider || model.provider === provider) &&
      [model.id, model.apiId, model.name].some(alias => alias.toLowerCase() === modelLabel.toLowerCase()));
    const model = matched.length === 1 ? matched[0] : undefined;
    const key = JSON.stringify([model?.provider ?? provider, model?.id ?? modelLabel.toLowerCase(), name]);
    const group = groups.get(key) ?? {
      rows: [], name, modelLabel, provider: model?.provider ?? provider, modelId: model?.id ?? "", requests: 0n, input: 0n, output: 0n,
    };
    group.rows.push(row.row);
    group.requests += requests;
    group.input += input;
    group.output += output;
    groups.set(key, group);
  }
  if (groups.size > MAX_WORKLOADS) {
    return { groups: [], problems: [...problems, `This file creates more than ${MAX_WORKLOADS} workloads. Split it into smaller imports.`], duplicates, inactive };
  }
  const prepared = [...groups.values()].flatMap((group, index) => {
    const input = average(group.input, group.requests);
    const output = average(group.output, group.requests);
    if (group.requests > maxRequests || input < 1n || input > maxTokens || output > maxTokens) {
      problems.push(`Row ${group.rows[0]}: the aggregated request or per-request token count is outside the builder’s range.`);
      return [];
    }
    return [{
      rows: group.rows, modelLabel: group.modelLabel,
      rounded: group.input % group.requests !== 0n || group.output % group.requests !== 0n,
      line: { ...blankLine(`import-${index + 1}`, group.name || `Imported workload ${index + 1}`),
        provider: group.provider ?? ("" as const), modelId: group.modelId, task: "" as const, quality: "" as const,
        requests: String(group.requests), input: String(input), output: String(output), routed: "0" },
    }];
  });
  return { groups: prepared, problems, duplicates, inactive };
}
