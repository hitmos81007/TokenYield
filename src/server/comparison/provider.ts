import type { ComparisonModel, ModelAnswer } from "../../domain/comparison/contracts";

export class ComparisonProviderError extends Error {
  constructor(public readonly code: "provider_quota" | "provider_error", public readonly retryAfterSeconds?: number) {
    super(code);
  }
}

export type ComparisonProvider = {
  supports(pair: readonly [ComparisonModel, ComparisonModel]): boolean;
  reserveMicroUsd: number;
  answer(model: ComparisonModel, prompt: string, signal: AbortSignal): Promise<ModelAnswer>;
  chargeMicroUsd(answer: ModelAnswer): number | null;
};
