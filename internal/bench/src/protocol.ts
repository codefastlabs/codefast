/** The messages between the parent and a library's child process. */

/**
 * `measure` checks then times every selected scenario; `check` only checks them; `list` only reports which scenarios
 * the library implements, building none.
 *
 * @since 0.0.0
 */
export type ChildMode = "measure" | "check" | "list";

/**
 * How long a `measure` child samples: `default` for a figure, `quick` for a direction, `profile` long enough for a CPU
 * profile to see the row and little else.
 *
 * @since 0.0.0
 */
export type SamplingProfile = "default" | "quick" | "profile";

/**
 * What the parent asks one child to do, passed as a single argument.
 *
 * @since 0.0.0
 */
export interface ChildRequest {
  readonly mode: ChildMode;
  /** Scenario ids to run, or `null` for every one the library implements. */
  readonly only: ReadonlyArray<string> | null;
  /** Seeds the order the child runs its scenarios in. */
  readonly seed: number;
  readonly sampling: SamplingProfile;
}

/**
 * The runtime one child measured on.
 *
 * @since 0.0.0
 */
export interface Fingerprint {
  readonly node: string;
  readonly v8: string;
  readonly platform: string;
  readonly arch: string;
  readonly cpu: string;
  readonly cpuCount: number;
}

/**
 * One scenario's timing in one child: logical operations per second, per sample.
 *
 * @since 0.0.0
 */
export interface ScenarioSamples {
  readonly id: string;
  readonly opsPerSecond: ReadonlyArray<number>;
}

/**
 * A scenario that threw while building, checking or timing.
 *
 * @since 0.0.0
 */
export interface ScenarioFailure {
  readonly id: string;
  readonly message: string;
}

/**
 * What one child sends back before it exits.
 *
 * @since 0.0.0
 */
export interface ChildResponse {
  /** Every scenario id the library implements, whatever the request selected. */
  readonly implemented: ReadonlyArray<string>;
  readonly samples: ReadonlyArray<ScenarioSamples>;
  readonly failures: ReadonlyArray<ScenarioFailure>;
  /** Each checked scenario's digest of one call's output, for those that declare one. */
  readonly digests: Readonly<Record<string, string>>;
  readonly fingerprint: Fingerprint;
  /** Whether the A/B redirect swapped the subject's build in this child. */
  readonly redirected: boolean;
}

/**
 * The argument prefix that carries a `ChildRequest` to the child.
 *
 * @since 0.0.0
 */
export const REQUEST_ARGUMENT_PREFIX = "--bench-request=";

/**
 * The global the A/B redirect sets once it has swapped a module in.
 *
 * @since 0.0.0
 */
export const REDIRECTED_KEY: symbol = Symbol.for("@internal/bench/redirected");
