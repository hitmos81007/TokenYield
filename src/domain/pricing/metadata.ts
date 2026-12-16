import type { Band, Model } from "./schema";

export const providerIds = ["openai", "anthropic", "google", "mistral", "deepseek", "together"] as const;
export const providerNames: Record<(typeof providerIds)[number], string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral AI",
  deepseek: "DeepSeek",
  together: "Together AI",
};

export function priceBandFor(model: Model, inputTokens: number): Band {
  return model.longInput && inputTokens > model.longInput.above ? model.longInput : model;
}
