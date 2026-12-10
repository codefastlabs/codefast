import { describe, expect, it } from "vitest";

import { pairRounds } from "#ab";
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

describe("pairRounds", () => {
  it("prices new over base per round and overall", () => {
    const rows = pairRounds(
      ["a", "missing"],
      [
        [response({ a: [100] }), response({ a: [110] })],
        [response({ a: [100] }), response({ a: [130] })],
        [response({ a: [100] }), response({ a: [120] })],
      ],
    );
    expect(rows).toEqual([
      { id: "a", baseOpsPerSecond: 100, newOpsPerSecond: 120, ratio: 1.2, roundRatios: [1.1, 1.3, 1.2] },
    ]);
  });
});
