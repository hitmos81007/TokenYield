import { randomUUID } from "node:crypto";
import { catalog } from "../../src/domain/pricing/catalog";
import { proposalOf } from "../../src/domain/engine/optimize";
import { QUALITY_VERSION, type PublishInput } from "../../src/domain/reports/contracts";
import type { Workload } from "../../src/domain/workload/workload";

export const workload: Workload = {
  id: "private-identifier", name: "Confidential Customer Team", provider: "openai", modelId: "openai-sol",
  requests: 30_000, input: 2000, output: 400, task: "classification", quality: "economy", prefix: 30,
  batch: 10, hit: 30, observedHit: false, routed: 20, allRoutine: true, sample: false, tokenVolume: 100,
  retention: "short", existing: "list", required: [],
};

export function publishInput(line = workload): PublishInput {
  return { lines: [line], assumptions: { proposals: [proposalOf(line)], meterline: false }, catalogVersion: catalog.version,
    qualityVersion: QUALITY_VERSION, publishConsent: true, idempotencyKey: randomUUID() };
}
