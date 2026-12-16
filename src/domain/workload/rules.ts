import type { Model } from "../pricing/schema";

export const tasks = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
export const requirements = ["frontier", "capable", "economy"] as const;
export const taskLabels = {
  chat: "Chat", classification: "Classification / extraction", summarisation: "Summarisation",
  code: "Code generation", rag: "RAG / Q&A", agentic: "Agentic / multi-step",
} satisfies Record<(typeof tasks)[number], string>;
export const qualityLabels = {
  frontier: "Must stay frontier", capable: "Good enough is fine", economy: "Cheapest that works",
} satisfies Record<(typeof requirements)[number], string>;

export function modelFits(model: Model, input: number, output: number, required: Model["capabilities"]): boolean {
  return input + output <= model.context && (model.maxInput === null || input <= model.maxInput) &&
    (model.maxOutput === null || output <= model.maxOutput) &&
    required.every(capability => model.capabilities.includes(capability));
}
