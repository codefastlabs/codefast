import { describe, expect, it } from "vitest";

import type { AbResult } from "#ab";
import { AB_SCHEMA, pairRounds, renderAbReport, summarizeVerdicts } from "#ab";
import type { ChildResponse } from "#protocol";

const fingerprint = { node: "24", v8: "13", platform: "darwin", arch: "arm64", cpu: "M1", cpuCount: 8 };

function response(samples: Record<string, ReadonlyArray<number>>): ChildResponse {
  return {
    implemented: Object.keys(samples),
    samples: Object.entries(samples).map(([id, opsPerSecond]) => ({ id, opsPerSecond })),
    failures: [],
    digests: {},
    fingerprint,
    redirected: false,
  };
}

const rows = pairRounds(
  ["a", "b", "missing"],
  [
    [response({ a: [100], b: [100] }), response({ a: [110], b: [101] })],
    [response({ a: [100], b: [100] }), response({ a: [130], b: [99] })],
    [response({ a: [100], b: [100] }), response({ a: [120], b: [100] })],
  ],
);

describe("pairRounds", () => {
  it("prices new over base per round and overall, and judges each row", () => {
    expect(rows.map((row) => row.id)).toEqual(["a", "b"]);
    expect(rows[0]).toMatchObject({
      id: "a",
      baseOpsPerSecond: 100,
      newOpsPerSecond: 120,
      ratio: 1.2,
      low: 1.1,
      high: 1.3,
    });
    expect(rows[0]?.roundRatios.map((ratio) => Number(ratio.toFixed(2)))).toEqual([1.1, 1.3, 1.2]);
    // Three rounds can never agree past p < 0.05, so even a 20% gain is inconclusive on them.
    expect(rows[0]?.verdict).toBe("inconclusive");
    expect(rows[1]?.verdict).toBe("unchanged");
  });
});

describe("summarizeVerdicts", () => {
  it("counts every verdict, zero included", () => {
    expect(summarizeVerdicts(rows)).toEqual({ faster: 0, slower: 0, unchanged: 1, inconclusive: 1 });
  });
});

describe("renderAbReport", () => {
  const result: AbResult = {
    schema: AB_SCHEMA,
    title: "t",
    createdAt: "2026-12-11T00:00:00.000Z",
    subject: "me",
    base: { ref: "main", commit: "0123456789abcdef" },
    identicalBuilds: true,
    rounds: 3,
    seed: 1,
    quick: false,
    fingerprint,
    thresholds: { minEffect: 0.05, significance: 0.05 },
    rows,
    summary: summarizeVerdicts(rows),
    failures: [{ side: "base", id: "a", message: "boom" }],
    missing: ["missing"],
  };

  it("prints a verdict per row, the tally, and what went wrong", () => {
    const text = renderAbReport(result);
    expect(text).toContain("me: working tree vs main (0123456789ab)");
    expect(text).toMatch(/a\s+100\s+120\s+1\.20×\s+1\.10–1\.30×\s+inconclusive/);
    expect(text).toContain("2 rows: 0 faster · 0 slower · 1 unchanged · 1 inconclusive");
    expect(text).toContain("byte-identical");
    expect(text).toContain("needs more rounds");
    expect(text).toContain("base · a: boom");
    expect(text).toContain("Not measured on both sides: missing");
  });
});
