/**
 * Adjusted handicap calculation for the Scottish Classic format.
 *
 * Formula: floor(handicap × reductionPct × (slopeRating / 113))
 *   - Pairs format: 85% reduction
 *   - Singles format: 95% reduction
 *   - Standard scratch slope = 113
 *
 * If no slope rating is provided, 113 is used (no slope adjustment).
 */

export function calcAdjustedHandicap(
  handicap: number,
  format: "pairs" | "singles",
  slopeRating?: number | null
): number {
  const pct = format === "pairs" ? 0.85 : 0.95;
  const slope = slopeRating ?? 113;
  return Math.floor(handicap * pct * (slope / 113));
}

/**
 * Returns a display string for the adjusted handicap.
 * If slope isn't set, appends a note.
 */
export function adjustedHandicapLabel(
  handicap: number,
  format: "pairs" | "singles",
  slopeRating?: number | null
): string {
  const adj = calcAdjustedHandicap(handicap, format, slopeRating);
  return slopeRating ? `${adj}` : `${adj}*`;
}
