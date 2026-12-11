/** The few statistics a result needs. */

/**
 * Returns the median of `values`.
 *
 * @throws Error when `values` is empty.
 *
 * @since 0.0.0
 */
export function median(values: ReadonlyArray<number>): number {
  if (values.length === 0) {
    throw new Error("median of no values");
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[middle] as number)
    : ((sorted[middle - 1] as number) + (sorted[middle] as number)) / 2;
}

/**
 * Returns the geometric mean of positive `values`.
 *
 * @throws Error when `values` is empty.
 *
 * @since 0.0.0
 */
export function geomean(values: ReadonlyArray<number>): number {
  if (values.length === 0) {
    throw new Error("geomean of no values");
  }
  return Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length);
}

/**
 * Returns `(max - min) / median`: how far apart the rounds landed, as a fraction of the figure.
 *
 * @since 0.0.0
 */
export function spread(values: ReadonlyArray<number>): number {
  if (values.length < 2) {
    return 0;
  }
  return (Math.max(...values) - Math.min(...values)) / median(values);
}
