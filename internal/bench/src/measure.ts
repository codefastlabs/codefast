/**
 * The timing loop: a fixed number of calls per sample, from a call site no other scenario shares. The harness owns it
 * so every library on a scenario is timed with the same batch, which an auto-batching engine does not guarantee.
 */

import type { SamplingProfile } from "#protocol";

/**
 * How long to warm up and sample one scenario.
 *
 * @since 0.0.0
 */
export interface SamplingOptions {
  readonly warmupMs: number;
  /** Sampling stops once both this much time has passed and `minSamples` were taken. */
  readonly timeMs: number;
  readonly minSamples: number;
}

/**
 * Each sampling profile's budget: `default` for a figure, `quick` for a smoke run that shows a direction and never a
 * figure, and `profile` for a CPU profile, long enough that the row's own frames outweigh setup.
 *
 * @since 0.0.0
 */
export const SAMPLING: Readonly<Record<SamplingProfile, SamplingOptions>> = {
  default: { warmupMs: 50, timeMs: 100, minSamples: 10 },
  quick: { warmupMs: 10, timeMs: 20, minSamples: 5 },
  profile: { warmupMs: 200, timeMs: 3000, minSamples: 10 },
};

/**
 * The shortest a sample may run. A sample repeats whole batches until it reaches this, so scheduler and clock jitter
 * stay small against it whatever a library's speed.
 *
 * @since 0.0.0
 */
export const MIN_SAMPLE_NS = 100_000;

type SyncSampler = (run: () => unknown, now: () => bigint, calls: number) => bigint;
type AsyncSampler = (run: () => unknown, now: () => bigint, calls: number) => Promise<bigint>;

/** Holds every result the loop produces, so no call is dead code to the compiler. */
const sink: { value: unknown } = { value: undefined };

/**
 * The script URL every compiled sampling loop names itself by, so a CPU profile attributes the loop's own frames to the
 * harness rather than to anonymous generated code.
 *
 * @since 0.0.0
 */
export const SAMPLER_URL = "bench:sampler";

/** Numbers each compiled loop, so no two share source text. */
let compiled = 0;

/**
 * Compiles a fresh sampling loop. Each scenario gets its own, so the `run()` call site inside it only ever sees that
 * scenario's closure and its inline cache is not shared with any other row.
 *
 * @remarks V8 shares one function's feedback between closures compiled from identical source, so the source carries
 * a serial; without it every loop would share the first one's call site.
 */
function compileSampler(isAsync: boolean): SyncSampler | AsyncSampler {
  compiled += 1;
  const call = isAsync ? "sink.value = await run();" : "sink.value = run();";
  const body = `// sampler ${String(compiled)}
  return ${isAsync ? "async " : ""}function sample(run, now, calls) {
    const start = now();
    for (let index = 0; index < calls; index += 1) { ${call} }
    return now() - start;
  };
  //# sourceURL=${SAMPLER_URL}`;
  // The loop has to be new code per scenario; a closure would share one call site across every row.
  // eslint-disable-next-line typescript/no-implied-eval
  return new Function("sink", body)(sink) as SyncSampler | AsyncSampler;
}

function nowNs(): bigint {
  return process.hrtime.bigint();
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof value === "object" && value !== null && "then" in value && typeof value.then === "function";
}

/**
 * One scenario's timing, split so every scenario in a child can warm up before any is sampled.
 *
 * @since 0.0.0
 */
export interface Timer {
  /** Runs whole batches for `ms`, and learns how many a sample needs to reach {@link MIN_SAMPLE_NS}. */
  warm(ms: number): Promise<void>;
  /** Samples until both the time budget and the sample count are met; nanoseconds per call, in the order taken. */
  sample(options: Pick<SamplingOptions, "timeMs" | "minSamples">): Promise<Float64Array>;
}

/**
 * Prepares to time `run` in samples of whole `batch`es, from a loop compiled for it alone.
 *
 * @remarks A function whose first call returns a thenable is awaited on every call, so each call also pays one
 * microtask turn. A sample takes as many batches as its warmup showed it needs to last {@link MIN_SAMPLE_NS}, so a
 * faster library takes more calls per sample, never fewer than one batch.
 *
 * @since 0.0.0
 */
export async function createTimer(run: () => unknown, batch: number): Promise<Timer> {
  const first = run();
  const isAsync = isThenable(first);
  if (isAsync) {
    await first;
  }
  const loop = compileSampler(isAsync);
  let batchesPerSample = 1;
  const takeSample = async (): Promise<number> => {
    const calls = batch * batchesPerSample;
    return Number(await loop(run, nowNs, calls)) / calls;
  };
  return {
    async warm(ms) {
      // A running minimum: a short batch takes hundreds of thousands of warm samples, too many to keep or spread.
      let fastest = Number.POSITIVE_INFINITY;
      const end = performance.now() + ms;
      do {
        fastest = Math.min(fastest, await takeSample());
      } while (performance.now() < end);
      batchesPerSample = Math.max(1, Math.ceil(MIN_SAMPLE_NS / Math.max(fastest * batch, 1)));
    },
    async sample({ timeMs, minSamples }) {
      const samples: Array<number> = [];
      const end = performance.now() + timeMs;
      while (samples.length < minSamples || performance.now() < end) {
        samples.push(await takeSample());
      }
      return Float64Array.from(samples);
    },
  };
}
