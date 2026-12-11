import { describe, expect, it } from "vitest";

import { readChildRequest, runScenarios } from "#child";
import { createTimer, SAMPLING, MIN_SAMPLE_NS } from "#measure";
import { REQUEST_ARGUMENT_PREFIX } from "#protocol";

const scenarios = [
  {
    id: "sum",
    group: "g",
    description: "d",
    batch: 100,
    check: (output: never) => {
      if ((output as number) !== 6) {
        throw new Error("wrong sum");
      }
    },
  },
  { id: "async", group: "g", description: "d", batch: 10, digest: (output: never) => `got ${String(output)}` },
  { id: "broken", group: "g", description: "d", batch: 1 },
  { id: "absent", group: "g", description: "d", batch: 1 },
];

describe("runScenarios", () => {
  it("checks, times and reports only what the library implements and the request selects", async () => {
    const result = await runScenarios(
      scenarios,
      {
        sum: () => () => [1, 2, 3].reduce((total, value) => total + value, 0),
        async: () => async () => 1,
        broken: () => {
          throw new Error("no");
        },
      },
      { mode: "measure", only: null, seed: 1, sampling: "quick" },
    );
    expect(result.implemented).toEqual(["sum", "async", "broken"]);
    expect(result.samples.map((sample) => sample.id).sort()).toEqual(["async", "sum"]);
    expect(result.samples.every((sample) => sample.opsPerSecond.every((value) => value > 0))).toBe(true);
    expect(result.failures).toEqual([{ id: "broken", message: "build: no" }]);
    expect(result.digests).toEqual({ async: "got 1" });
  });

  it("reports a failed check and times nothing in check mode", async () => {
    const result = await runScenarios(
      scenarios,
      { sum: () => () => 7 },
      { mode: "check", only: ["sum"], seed: 1, sampling: "quick" },
    );
    expect(result.samples).toEqual([]);
    expect(result.failures).toEqual([{ id: "sum", message: "check: wrong sum" }]);
  });
});

describe("warm-up order", () => {
  it("warms every scenario before it samples any", async () => {
    const calls: Array<string> = [];
    const row = (id: string) => ({ id, group: "g", description: "d", batch: 1 });
    await runScenarios(
      [row("a"), row("b")],
      { a: () => () => calls.push("a"), b: () => () => calls.push("b") },
      { mode: "measure", only: null, seed: 1, sampling: "quick" },
    );
    const runs = calls.filter((id, index) => id !== calls[index - 1]);
    // Check both, warm both, then sample both: six runs. Warming each just before its samples would give two.
    expect(runs).toHaveLength(6);
  });
});

describe("checkCalls", () => {
  it("checks and digests that many calls, joined in call order", async () => {
    let serial = 0;
    const result = await runScenarios(
      [
        {
          id: "counter",
          group: "g",
          description: "d",
          batch: 1,
          checkCalls: 3,
          digest: (output: never) => String(output),
        },
      ],
      { counter: () => () => serial++ },
      { mode: "check", only: null, seed: 1, sampling: "quick" },
    );
    expect(result.digests).toEqual({ counter: "0\n1\n2" });
  });
});

describe("runScenarios in list mode", () => {
  it("reports what the library implements and builds nothing", async () => {
    let built = 0;
    const result = await runScenarios(
      scenarios,
      {
        sum: () => {
          built += 1;
          return () => 6;
        },
      },
      { mode: "list", only: null, seed: 1, sampling: "quick" },
    );
    expect(result).toEqual({ implemented: ["sum"], samples: [], failures: [], digests: {} });
    expect(built).toBe(0);
  });
});

describe("readChildRequest", () => {
  it("reads the request argument", () => {
    const request = { mode: "check", only: null, seed: 3, sampling: "quick" };
    expect(readChildRequest(["node", "x", `${REQUEST_ARGUMENT_PREFIX}${JSON.stringify(request)}`])).toEqual(request);
  });

  it("explains itself when run directly", () => {
    expect(() => readChildRequest(["node", "x"])).toThrow("benchmark child");
  });
});

describe("createTimer", () => {
  it("takes at least the minimum samples, each a time per call", async () => {
    const timer = await createTimer(() => Math.sqrt(2), 1000);
    await timer.warm(1);
    const samples = await timer.sample({ timeMs: 1, minSamples: 4 });
    expect(samples.length).toBeGreaterThanOrEqual(4);
    expect([...samples].every((ns) => ns > 0 && ns < 1e6)).toBe(true);
  });

  it("repeats whole batches until a sample lasts the minimum", async () => {
    let calls = 0;
    const timer = await createTimer(() => (calls += 1), 1);
    await timer.warm(1);
    calls = 0;
    await timer.sample({ timeMs: 0, minSamples: 1 });
    // A trivial call takes far less than a nanosecond per MIN_SAMPLE_NS, so one sample runs many batches.
    expect(calls).toBeGreaterThan(1);
    expect(calls).toBeLessThan(MIN_SAMPLE_NS * 10);
  });

  it("warms a one-call batch for the default warmup without running out of stack", async () => {
    const timer = await createTimer(() => 1, 1);
    await expect(timer.warm(SAMPLING.default.warmupMs)).resolves.toBeUndefined();
  });

  it("awaits an async function's first call instead of dropping it", async () => {
    let settled = 0;
    const timer = await createTimer(async () => {
      await Promise.resolve();
      settled += 1;
    }, 1);
    expect(settled).toBe(1);
    await timer.warm(1);
    expect(settled).toBeGreaterThan(1);
  });
});
