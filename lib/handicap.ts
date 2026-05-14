/**
 * Adjusted handicap calculation for the Scottish Classic format.
 *
 * Formula: round(handicap × (slope / 113) + (courseRating − par)) × reductionPct, then round
 *   - Pairs format: 85% reduction
 *   - Singles format: 95% reduction
 *   - Standard scratch slope = 113
 *
 * If slope, courseRating, or par are missing, the corresponding term is neutralised
 * (slope falls back to 113, and the CR−par term falls back to 0).
 */

export function calcAdjustedHandicap(
  handicap: number,
  format: "pairs" | "singles",
  slopeRating?: number | null,
  courseRating?: number | null,
  par?: number | null
): number {
  const pct = format === "pairs" ? 0.85 : 0.95;
  const slope = slopeRating ?? 113;
  const crMinusPar =
    courseRating != null && par != null ? courseRating - par : 0;
  const courseHandicap = handicap * (slope / 113) + crMinusPar;
  return Math.round(courseHandicap * pct);
}

/**
 * Returns a display string for the adjusted handicap.
 * Appends `*` if slope, course rating, or par are missing (incomplete inputs).
 */
export function adjustedHandicapLabel(
  handicap: number,
  format: "pairs" | "singles",
  slopeRating?: number | null,
  courseRating?: number | null,
  par?: number | null
): string {
  const adj = calcAdjustedHandicap(handicap, format, slopeRating, courseRating, par);
  const complete = slopeRating != null && courseRating != null && par != null;
  return complete ? `${adj}` : `${adj}*`;
}
