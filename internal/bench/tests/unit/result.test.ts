import { describe, expect, it } from "vitest";

import type { ChildResponse } from "#protocol";
import { renderConsoleReport, formatOps, formatRatio } from "#report";
import { buildRunResult, digestMismatches, RESULT_SCHEMA } from "#result";

const fingerprint = { node: "24.15.0", v8: "13", platform: "darwin", arch: "arm64", cpu: "M1", cpuCount: 8 };

function response(
  samples: Record<string, ReadonlyArray<number>>,
  failures: ChildResponse["failures"] = [],
  digests: ChildResponse["digests"] = {},
): ChildResponse {
  return {
    implemented: Object.keys(samples),
    samples: Object.entries(samples).map(([id, opsPerSecond]) => ({ id, opsPerSecond })),
    failures,
    digests,
    fingerprint,
    redirected: false,
  };
}

const scenarios = [
  { id: "fast", group: "micro", description: "d", batch: 100 },
  { id: "slow", group: "micro", description: "d", batch: 1 },
  { id: "only-me", group: "extra", description: "d", batch: 1 },
];

const result = buildRunResult({
  title: "Suite",
  createdAt: "2026-12-08T00:00:00.000Z",
  seed: 5,
  quick: false,
  libraries: [
    { name: "me", version: "1.0.0", role: "subject" },
    { name: "them", version: "2.0.0", role: "competitor" },
  ],
  scenarios,
  responses: new Map([
    [
      "me",
      [
        response({ fast: [200, 210, 190], slow: [10], "only-me": [5] }),
        response({ fast: [220], slow: [12], "only-me": [5] }),
      ],
    ],
    [
      "them",
      [
        response({ fast: [100], slow: [20] }, [{ id: "slow", message: "check: boom" }]),
        response({ fast: [100], slow: [20] }, [{ id: "slow", message: "check: boom" }]),
      ],
    ],
  ]),
});

describe("buildRunResult", () => {
  it("takes each round's median sample, then the median over rounds", () => {
    expect(result.schema).toBe(RESULT_SCHEMA);
    expect(result.rounds).toBe(2);
    expect(result.scenarios[0]?.cells["me"]).toEqual({ opsPerSecond: 210, spread: 20 / 210 });
  });

  it("leaves a library's missing row null", () => {
    expect(result.scenarios[2]?.cells["them"]).toBeNull();
  });

  it("drops the cell of a row a library failed, and summarizes the rows both sides measured", () => {
    expect(result.scenarios[1]?.cells["them"]).toBeNull();
    expect(result.summary).toEqual([
      { library: "them", compared: 1, wins: 1, losses: 0, behind: [], geomeanRatio: 2.1, medianRatio: 2.1 },
    ]);
  });

  it("drops the cell of a library whose digest differed in any round", () => {
    const mismatched = buildRunResult({
      title: "x",
      createdAt: "x",
      seed: 1,
      quick: false,
      libraries: [
        { name: "me", version: "1", role: "subject" },
        { name: "them", version: "1", role: "competitor" },
      ],
      scenarios: [{ id: "fast", group: "g", description: "d", batch: 1 }],
      responses: new Map([
        ["me", [response({ fast: [2] }, [], { fast: "a" }), response({ fast: [2] }, [], { fast: "a" })]],
        ["them", [response({ fast: [1] }, [], { fast: "a" }), response({ fast: [1] }, [], { fast: "b" })]],
      ]),
    });
    expect(mismatched.scenarios[0]?.cells["them"]).toBeNull();
    expect(mismatched.failures).toEqual([{ library: "them", id: "fast", message: "output differs from me's" }]);
    expect(mismatched.summary[0]?.compared).toBe(0);
  });

  it("lists the rows the subject loses, furthest behind first, marking a noisy side", () => {
    const behind = buildRunResult({
      title: "x",
      createdAt: "x",
      seed: 1,
      quick: false,
      libraries: [
        { name: "me", version: "1", role: "subject" },
        { name: "them", version: "1", role: "competitor" },
      ],
      scenarios: ["a", "b", "c"].map((id) => ({ id, group: "g", description: "d", batch: 1 })),
      responses: new Map([
        ["me", [response({ a: [9], b: [5], c: [20] }), response({ a: [9], b: [5], c: [20] })]],
        ["them", [response({ a: [10], b: [10], c: [10] }), response({ a: [10], b: [20], c: [10] })]],
      ]),
    });
    expect(behind.summary[0]?.behind).toEqual([
      { id: "b", ratio: 1 / 3, noisy: true },
      { id: "a", ratio: 0.9, noisy: false },
    ]);
    expect(renderConsoleReport(behind)).toContain("them: b 0.33×†, a 0.90×");
  });

  it("reports each failure once", () => {
    expect(result.failures).toEqual([{ library: "them", id: "slow", message: "check: boom" }]);
  });

  it("refuses a run with no subject response", () => {
    expect(() =>
      buildRunResult({
        title: "x",
        createdAt: "x",
        seed: 1,
        quick: false,
        libraries: [{ name: "me", version: "1", role: "subject" }],
        scenarios,
        responses: new Map(),
      }),
    ).toThrow("The subject produced no response");
  });
});

describe("digestMismatches", () => {
  it("names every library whose digest differs from the subject's", () => {
    expect(
      digestMismatches(
        ["me", "a", "b", "c"],
        [
          response({}, [], { x: "1", y: "2" }),
          response({}, [], { x: "1", y: "3" }),
          response({}, [], { x: "9" }),
          undefined,
        ],
      ),
    ).toEqual([
      { library: "b", id: "x", message: "output differs from me's" },
      { library: "a", id: "y", message: "output differs from me's" },
    ]);
  });

  it("falls back to the first library with a digest", () => {
    expect(
      digestMismatches(["me", "a", "b"], [response({}), response({}, [], { x: "1" }), response({}, [], { x: "2" })]),
    ).toEqual([{ library: "b", id: "x", message: "output differs from a's" }]);
  });
});

describe("reports", () => {
  it("formats throughput and ratios", () => {
    expect(formatOps(1_234_567)).toBe("1.23M");
    expect(formatOps(45_600)).toBe("45.6k");
    expect(formatOps(7.891)).toBe("7.89");
    expect(formatOps(999.7)).toBe("1.00k");
    expect(formatOps(999_700)).toBe("1.00M");
    expect(formatRatio(1.4249)).toBe("1.42×");
    expect(formatRatio(null)).toBe("—");
  });

  it("renders every row, the summary and the failures for the terminal", () => {
    const text = renderConsoleReport(result);
    expect(text).toContain("only-me");
    expect(text).toContain("2.10×");
    expect(text).toContain("them · slow: check: boom");
  });

  it("names the environment and explains spread and the noise mark", () => {
    const text = renderConsoleReport(result);
    expect(text).toContain("Node 24.15.0 · darwin/arm64 · M1 ×8 · 2 rounds · default profile · seed 5");
    expect(text).toContain("† marks a ratio either of whose sides spread past ±20%");
  });

  it("marks a ratio whose either side spreads past the threshold", () => {
    expect(renderConsoleReport(result)).not.toContain("2.10×†");
    const [fast, ...rest] = result.scenarios;
    if (fast === undefined) {
      throw new Error("fixture has a fast row");
    }
    const noisy = {
      ...result,
      scenarios: [{ ...fast, cells: { ...fast.cells, them: { opsPerSecond: 100, spread: 0.3 } } }, ...rest],
    };
    expect(renderConsoleReport(noisy)).toMatch(/fast\s+210\s+±10%\s+2\.10×†/);
    expect(renderConsoleReport({ ...noisy, rounds: 1 })).not.toContain("2.10×†");
  });

  it("shows no spread for a single round", () => {
    expect(renderConsoleReport({ ...result, rounds: 1 })).toMatch(/fast\s+210\s+—/);
  });
});
