import type { Score } from "./types";

export function front9(scores: Score[]): number {
  return scores
    .filter((s) => s.hole_number >= 1 && s.hole_number <= 9)
    .reduce((sum, s) => sum + s.stableford_points, 0);
}

export function back9(scores: Score[]): number {
  return scores
    .filter((s) => s.hole_number >= 10 && s.hole_number <= 18)
    .reduce((sum, s) => sum + s.stableford_points, 0);
}

export function roundTotal(scores: Score[]): number {
  return scores.reduce((sum, s) => sum + s.stableford_points, 0);
}

export function compTotal(rounds: Score[][]): number {
  return rounds.reduce((sum, round) => sum + roundTotal(round), 0);
}
