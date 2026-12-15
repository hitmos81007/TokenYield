import type { Proposal } from "./optimize";

export const presets = ["conservative", "expected", "optimistic", "custom"] as const;
export type Preset = (typeof presets)[number];
export const presetNotes: Record<Preset, string> = {
  conservative: "Uses 75% of the reviewed routing, cache-hit and batch assumptions, rounded down.",
  expected: "Uses the assumptions you accepted in the workload builder.",
  optimistic: "Uses 125% of the reviewed routing, cache-hit and batch assumptions, rounded up and capped at 100%. Unproven levers start at zero.",
  custom: "Uses your edits for the selected workload. Current spend stays fixed.",
};
const shares = ["routed", "hit", "batch"] as const;
const qualityRank = { economy: 0, capable: 1, frontier: 2 };

export function presetProposals(accepted: Proposal[], preset: Exclude<Preset, "custom">): Proposal[] {
  return accepted.map(proposal => {
    const next = { ...proposal };
    for (const key of shares) {
      if (preset === "conservative") next[key] = Math.floor(proposal[key] * 0.75);
      if (preset === "optimistic") next[key] = Math.min(100, Math.ceil(proposal[key] * 1.25));
    }
    return next;
  });
}

export function qualityChanged(original: Proposal, current: Proposal) {
  return Math.sign(qualityRank[current.quality] - qualityRank[original.quality]);
}
