import { describe, it, expect } from "vitest";
import { front9, back9, roundTotal, compTotal } from "@/lib/scoring";
import type { Score } from "@/lib/types";

function makeScores(points: number[]): Score[] {
  return points.map((p, i) => ({
    id: `s${i}`,
    round_id: "r1",
    player_id: "p1",
    hole_number: i + 1,
    stableford_points: p,
  }));
}

describe("front9", () => {
  it("sums holes 1-9", () => {
    const scores = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(front9(scores)).toBe(21);
  });

  it("returns 0 for empty scores", () => {
    expect(front9([])).toBe(0);
  });

  it("handles partial front 9 (only some holes entered)", () => {
    const scores = makeScores([2, 3, 2]);
    expect(front9(scores)).toBe(7);
  });
});

describe("back9", () => {
  it("sums holes 10-18", () => {
    const scores = makeScores([0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    expect(back9(scores)).toBe(20);
  });

  it("returns 0 for empty scores", () => {
    expect(back9([])).toBe(0);
  });
});

describe("roundTotal", () => {
  it("sums all 18 holes", () => {
    const scores = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    expect(roundTotal(scores)).toBe(41);
  });
});

describe("compTotal", () => {
  it("sums totals across multiple rounds", () => {
    const round1 = makeScores([2, 3, 2, 2, 1, 4, 2, 3, 2, 2, 3, 1, 4, 2, 2, 3, 2, 1]);
    const round2 = makeScores([3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2, 2]);
    expect(compTotal([round1, round2])).toBe(83);
  });

  it("returns 0 for no rounds", () => {
    expect(compTotal([])).toBe(0);
  });
});
