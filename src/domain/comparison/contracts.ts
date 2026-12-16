import { z } from "zod";

export const comparisonModels = {
  "gemini-3.5-flash-lite": { name: "Gemini 3.5 Flash-Lite", input: "0.30", output: "2.50" },
  "gemini-3.1-flash-lite": { name: "Gemini 3.1 Flash-Lite", input: "0.25", output: "1.50" },
} as const;
export type ComparisonModel = keyof typeof comparisonModels;
export const MAX_COMPARISON_PROMPT = 800;
export const comparisonRequest = z.strictObject({
  current: z.enum(Object.keys(comparisonModels) as ComparisonModel[]),
  recommended: z.enum(Object.keys(comparisonModels) as ComparisonModel[]),
  prompt: z.string().trim().min(1).max(MAX_COMPARISON_PROMPT),
  consent: z.literal(true),
}).refine(value => value.current !== value.recommended);

export type ModelAnswer = { model: ComparisonModel; latencyMs: number; text: string | null;
  usage: { input: number; output: number; thinking: number; cost: string } | null };
