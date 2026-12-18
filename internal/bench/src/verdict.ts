/**
 * What a paired comparison of two builds concludes, decided in code so every reader of an `ab` run reaches the same
 * call: a change has to be both large enough to matter and consistent enough across rounds to be real.
 */
import { median } from "#stats";

/**
 * `faster` or `slower`: the median ratio clears {@link MIN_EFFECT} and the rounds agree on its direction past
 * {@link SIGNIFICANCE}. `unchanged`: the median ratio is within {@link MIN_EFFECT} of 1×. `inconclusive`: the median
 * clears it but the rounds disagree, so more rounds are needed before anything is claimed.
 *
 * @since 0.0.0
 */
export type Verdict = "faster" | "slower" | "unchanged" | "inconclusive";

/**
 * The smallest change a verdict calls faster or slower, as a fraction of the base. Two `ab` invocations of identical
 * builds do not land exactly together, so a change smaller than their gap is not something one run can show.
 *
 * @since 0.0.0
 */
export const MIN_EFFECT = 0.05;

/**
 * The two-sided sign-test p-value below which the rounds count as agreeing. With six rounds, the default, every round
 * has to point the same way; with ten, one may dissent.
 *
 * @since 0.0.0
 */
export const SIGNIFICANCE = 0.05;

function binomial(n: number, k: number): number {
  let result = 1;
  for (let index = 1; index <= k; index += 1) {
    result = (result * (n - k + index)) / index;
  }
  return result;
}

/**
 * Returns the two-sided sign-test p-value of `above` rounds against `below`: how likely a split at least this lopsided
 * is when neither side is faster. Ties carry no direction and are left out by the caller.
 *
 * @since 0.0.0
 */
export function signTest(above: number, below: number): number {
  const n = above + below;
  if (n === 0) {
    return 1;
  }
  const fewer = Math.min(above, below);
  let tail = 0;
  for (let k = 0; k <= fewer; k += 1) {
    tail += binomial(n, k);
  }
  return Math.min(1, (2 * tail) / 2 ** n);
}

/**
 * One row's verdict and the figures behind it.
 *
 * @since 0.0.0
 */
export interface Judgement {
  readonly verdict: Verdict;
  /** The median of the round ratios. */
  readonly ratio: number;
  /** The lowest and highest round ratio. */
  readonly low: number;
  readonly high: number;
  /** The sign-test p-value of the rounds above 1× against those below. */
  readonly p: number;
}

/**
 * Judges one row from its round ratios, new over base.
 *
 * @throws Error when there are no rounds.
 *
 * @since 0.0.0
 */
export function judge(roundRatios: ReadonlyArray<number>): Judgement {
  const ratio = median(roundRatios);
  const p = signTest(roundRatios.filter((value) => value > 1).length, roundRatios.filter((value) => value < 1).length);
  const low = Math.min(...roundRatios);
  const high = Math.max(...roundRatios);
  if (Math.abs(Math.log(ratio)) < Math.log(1 + MIN_EFFECT)) {
    return { verdict: "unchanged", ratio, low, high, p };
  }
  if (p >= SIGNIFICANCE) {
    return { verdict: "inconclusive", ratio, low, high, p };
  }
  return { verdict: ratio > 1 ? "faster" : "slower", ratio, low, high, p };
}
