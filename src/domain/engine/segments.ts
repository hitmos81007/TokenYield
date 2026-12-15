import { CostDecimal as D } from "./baseline";
import { priceBandFor, type Model, type Rates } from "../pricing/schema";
import type { Workload } from "../workload/workload";

export type Placement = { model: Model; requests: InstanceType<typeof D>; input: number; output: number };
type CachedRates = NonNullable<ReturnType<typeof priceBandFor>["cache"]>;
const UNIT = 1_000_000;

export function meetsCacheMinimum(cache: CachedRates | null, input: number, line: Workload): cache is CachedRates {
  if (!cache || line.prefix === 0) return false;
  if (cache.minimumPrefix === null) return line.observedHit && line.hit > 0;
  return new D(input).times(line.prefix).div(100).gte(cache.minimumPrefix);
}

function charge(requests: InstanceType<typeof D>, tokens: InstanceType<typeof D>, rate: string) {
  return requests.mul(tokens).mul(rate).div(UNIT);
}

function priceSegment(
  placement: Placement, line: Workload, mode: "sync" | "batch", rates: Rates, cache: CachedRates | null,
) {
  const { model, requests, input, output } = placement;
  const prefix = new D(input).mul(line.prefix).div(100);
  const standardTail = cache?.type === "implicit" ? (cache.trailingStandard ?? 0) : 0;
  const verifiedForModel = cache?.minimumPrefix !== null || model.id === line.modelId;
  const availablePrefix = verifiedForModel && meetsCacheMinimum(cache, input, line)
    ? D.min(prefix, Math.max(0, input - standardTail)) : new D(0);
  const read = availablePrefix.mul(line.hit).div(100);
  const write = cache?.type === "explicit" ? availablePrefix.minus(read) : new D(0);
  const uncached = new D(input).minus(read).minus(write);
  const inputCost = charge(requests, uncached, rates.input);
  const outputCost = charge(requests, new D(output), rates.output);
  const readCost = cache ? charge(requests, read, cache.read) : new D(0);
  const writeCost = cache?.type === "explicit" ? charge(requests, write, cache.write[line.retention]) : new D(0);
  return {
    model, mode, requests, tokens: { uncached, read, write, output }, rates,
    cacheSource: availablePrefix.gt(0) && cache ? cache.source : null,
    cacheReadRate: availablePrefix.gt(0) ? cache?.read : undefined,
    cacheWriteRate: write.gt(0) && cache?.type === "explicit" ? cache.write[line.retention] : undefined,
    composition: { inputCost, outputCost, readCost, writeCost },
    cost: inputCost.plus(outputCost).plus(readCost).plus(writeCost),
  };
}

export type Segment = ReturnType<typeof priceSegment>;

export function pricePlacement(placement: Placement, line: Workload, useCache: boolean, useBatch: boolean): Segment[] {
  const band = priceBandFor(placement.model, placement.input);
  const eligible = useBatch && band.batch ? placement.requests.mul(line.batch).div(100) : new D(0);
  const sync = placement.requests.minus(eligible);
  const segments: Segment[] = [];
  if (sync.gt(0)) {
    segments.push(priceSegment({ ...placement, requests: sync }, line, "sync", band.standard, useCache ? band.cache : null));
  }
  if (eligible.gt(0) && band.batch) {
    segments.push(priceSegment({ ...placement, requests: eligible }, line, "batch", band.batch, useCache ? band.batch.cache : null));
  }
  return segments;
}
