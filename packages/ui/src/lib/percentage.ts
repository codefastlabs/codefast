/**
 * Converts a value to its share of the range as a percentage, clamped to it, with a reversed range swapped.
 *
 * @since 0.17.0
 */
export function getPercentage(value: number, min: number, max: number): number {
  const lower = Math.min(min, max);
  const range = Math.max(min, max) - lower;

  return range > 0 ? Math.min(100, Math.max(0, ((value - lower) / range) * 100)) : 0;
}
