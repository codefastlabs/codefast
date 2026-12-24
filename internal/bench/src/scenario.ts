/** What a suite declares once per row, and what each library supplies for it. */

/**
 * One row of a suite, declared once and shared by every library.
 *
 * @typeParam Output - What one call of the timed function returns, as `check` reads it.
 *
 * @since 0.0.0
 */
export interface Scenario<Output = unknown> {
  readonly id: string;
  readonly group: string;
  readonly description: string;
  /**
   * Calls the timed loop runs back to back as one unit; a sample repeats whole batches until it lasts the harness's
   * minimum, so a row whose single call is short needs no batch tuning to be timed fairly.
   */
  readonly batch: number;
  /** Throws when one call's output shows the work did not happen. Runs once per library before anything is timed. */
  readonly check?: ((output: Output) => void) | undefined;
  /**
   * Reduces one call's output to a string every library must produce identically; `check` and a bench run fail on a
   * library whose digest differs from the subject's, so a ratio never compares different work.
   */
  readonly digest?: ((output: Output) => string) | undefined;
  /**
   * How many calls `check` and `digest` read, for a timed function whose calls differ — a cursor over a stream, a
   * counter. Their digests are joined in call order. Defaults to 1.
   */
  readonly checkCalls?: number | undefined;
}

/**
 * The function a builder returns: one call is one operation.
 *
 * @since 0.0.0
 */
export type Timed<Output = unknown> = () => Output;

/**
 * Prepares a scenario for one library outside the timed loop and returns the function to time.
 *
 * @since 0.0.0
 */
export type Builder<Output = unknown> = () => Timed<Output>;

/**
 * What one call of a scenario's timed function returns, read from its `check`.
 *
 * @since 0.0.0
 */
export type OutputOf<S> = S extends Scenario<infer Output> ? Output : never;

/**
 * A library's implementations, by scenario id; a missing id reads `—` in every report.
 *
 * @since 0.0.0
 */
export type Implementations<Scenarios extends ReadonlyArray<Scenario<never>>> = {
  readonly [S in Scenarios[number] as S["id"]]?: Builder<OutputOf<S>>;
};

/**
 * Declares a suite's scenarios, keeping each id literal so `Implementations` can key on it.
 *
 * @throws Error when two scenarios share an id or a batch factor is not a positive integer.
 *
 * @since 0.0.0
 */
export function defineScenarios<const Scenarios extends ReadonlyArray<Scenario<never>>>(
  scenarios: Scenarios,
): Scenarios {
  const seen = new Set<string>();
  for (const scenario of scenarios) {
    if (seen.has(scenario.id)) {
      throw new Error(`Duplicate scenario id "${scenario.id}"`);
    }
    seen.add(scenario.id);
    if (!Number.isInteger(scenario.batch) || scenario.batch < 1) {
      throw new Error(`Scenario "${scenario.id}" has batch ${String(scenario.batch)}; it must be a positive integer`);
    }
    const checkCalls = scenario.checkCalls ?? 1;
    if (!Number.isInteger(checkCalls) || checkCalls < 1) {
      throw new Error(`Scenario "${scenario.id}" has checkCalls ${String(checkCalls)}; it must be a positive integer`);
    }
  }
  return scenarios;
}
