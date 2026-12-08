/**
 * The timing loop: a fixed number of calls per sample, from a call site no other scenario shares. The harness owns it
 * so every library on a scenario is timed with the same batch, which an auto-batching engine does not guarantee.
 */

/** How long to warm up and sample one scenario. */
export interface MeasureOptions {
  /** Calls one sample times back to back; the same for every library on a scenario. */
  readonly batch: number;
  readonly warmupMs: number;
  /** Sampling stops once both this much time has passed and `minSamples` were taken. */
  readonly timeMs: number;
  readonly minSamples: number;
}

/** The sampling a run uses unless it is quick, minus the scenario's batch. */
export const DEFAULT_SAMPLING = { warmupMs: 50, timeMs: 100, minSamples: 10 } as const;

/** The sampling of a smoke run: enough to see a direction, never a figure. */
export const QUICK_SAMPLING = { warmupMs: 10, timeMs: 20, minSamples: 5 } as const;

type SyncSampler = (run: () => unknown, now: () => bigint, batch: number) => bigint;
type AsyncSampler = (run: () => unknown, now: () => bigint, batch: number) => Promise<bigint>;

/** Holds every result the loop produces, so no call is dead code to the compiler. */
const sink: { value: unknown } = { value: undefined };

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
  return ${isAsync ? "async " : ""}function sample(run, now, batch) {
    const start = now();
    for (let index = 0; index < batch; index += 1) { ${call} }
    return now() - start;
  };`;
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
 * Times `run` and returns nanoseconds per call, one figure per sample, in the order they were taken.
 *
 * @remarks A function whose first call returns a thenable is awaited on every call, so each call also pays one
 * microtask turn.
 */
export async function measure(run: () => unknown, options: MeasureOptions): Promise<Float64Array> {
  const isAsync = isThenable(run());
  const sample = compileSampler(isAsync);
  const takeSample = async (): Promise<number> => Number(await sample(run, nowNs, options.batch)) / options.batch;
  const warmupEnd = performance.now() + options.warmupMs;
  while (performance.now() < warmupEnd) {
    await takeSample();
  }
  const samples: Array<number> = [];
  const end = performance.now() + options.timeMs;
  while (samples.length < options.minSamples || performance.now() < end) {
    samples.push(await takeSample());
  }
  return Float64Array.from(samples);
}
