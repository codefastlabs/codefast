import { describe, expect, it } from "vitest";

import { readChildRequest, runScenarios } from "#child";
import { measure } from "#measure";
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
      { mode: "measure", only: null, seed: 1, quick: true },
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
      { mode: "check", only: ["sum"], seed: 1, quick: true },
    );
    expect(result.samples).toEqual([]);
    expect(result.failures).toEqual([{ id: "sum", message: "check: wrong sum" }]);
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
      { mode: "check", only: null, seed: 1, quick: true },
    );
    expect(result.digests).toEqual({ counter: "0\n1\n2" });
  });
});

describe("readChildRequest", () => {
  it("reads the request argument", () => {
    const request = { mode: "check", only: null, seed: 3, quick: true };
    expect(readChildRequest(["node", "x", `${REQUEST_ARGUMENT_PREFIX}${JSON.stringify(request)}`])).toEqual(request);
  });

  it("explains itself when run directly", () => {
    expect(() => readChildRequest(["node", "x"])).toThrow("benchmark child");
  });
});

describe("measure", () => {
  it("takes at least the minimum samples, each a time per call", async () => {
    const samples = await measure(() => Math.sqrt(2), { batch: 1000, warmupMs: 1, timeMs: 1, minSamples: 4 });
    expect(samples.length).toBeGreaterThanOrEqual(4);
    expect([...samples].every((ns) => ns > 0 && ns < 1e6)).toBe(true);
  });
});
