import { SEVERITY_WEIGHT, type Signal, type Verdict } from "./schema";

export const BANDS = { suspicious: 35, dangerous: 70 } as const;

export function verdictFor(score: number): Verdict {
  if (score >= BANDS.dangerous) return "dangerous";
  if (score >= BANDS.suspicious) return "suspicious";
  return "safe";
}

/**
 * Rule score with noisy-OR: each independent piece of evidence adds its weight
 * as a probability, so many weak signals add up but never exceed 100.
 */
export function ruleScore(signals: Signal[]): number {
  const seen = new Set<string>();
  let keep = 1;
  let trustCount = 0;
  for (const s of signals) {
    if (s.trust) {
      trustCount += 1;
      continue;
    }
    const key = `${s.source}:${s.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    keep *= 1 - SEVERITY_WEIGHT[s.severity];
  }
  let score = (1 - keep) * 100;
  score *= 0.85 ** Math.min(trustCount, 2);
  return Math.round(score);
}

export function hardFloor(signals: Signal[]): number {
  return signals.reduce((max, s) => (s.floor && !s.trust ? Math.max(max, s.floor) : max), 0);
}

export interface FusionInput {
  signals: Signal[];
  aiScore?: number;
}

export interface FusionResult {
  score: number;
  verdict: Verdict;
  ruleScore: number;
  floor: number;
}

/**
 * Final score = max(hard floor, weighted blend, 85% of the strongest opinion).
 * - Hard floors come from code checks (lookalike domain, UPI PIN trick, prompt
 *   injection) and cannot be lowered by the AI.
 * - The AI can raise a score freely but can lower soft rule evidence by at most 15%.
 */
export function fuse({ signals, aiScore }: FusionInput): FusionResult {
  const rules = ruleScore(signals);
  const floor = hardFloor(signals);
  let score: number;
  if (aiScore === undefined) {
    score = Math.max(floor, rules);
  } else {
    const blended = 0.6 * aiScore + 0.4 * rules;
    const strongest = 0.85 * Math.max(aiScore, rules);
    score = Math.max(floor, blended, strongest);
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, verdict: verdictFor(score), ruleScore: rules, floor };
}
