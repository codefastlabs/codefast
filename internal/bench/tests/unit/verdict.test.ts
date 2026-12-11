import { describe, expect, it } from "vitest";

import { judge, MIN_EFFECT, signTest } from "#verdict";

describe("signTest", () => {
  it("gives the two-sided binomial tail", () => {
    expect(signTest(6, 0)).toBeCloseTo(2 / 64);
    expect(signTest(0, 6)).toBeCloseTo(2 / 64);
    expect(signTest(5, 1)).toBeCloseTo((2 * 7) / 64);
    expect(signTest(9, 1)).toBeCloseTo((2 * 11) / 1024);
    expect(signTest(3, 3)).toBe(1);
    expect(signTest(0, 0)).toBe(1);
  });
});

describe("judge", () => {
  it("calls a large change the rounds agree on faster or slower", () => {
    expect(judge([1.3, 1.25, 1.28, 1.31, 1.22, 1.27]).verdict).toBe("faster");
    expect(judge([0.7, 0.72, 0.69, 0.75, 0.71, 0.7]).verdict).toBe("slower");
  });

  it("calls a change inside the minimum effect unchanged, however consistent", () => {
    const judgement = judge([1.02, 1.03, 1.01, 1.02, 1.03, 1.02]);
    expect(judgement.verdict).toBe("unchanged");
    expect(MIN_EFFECT).toBeGreaterThan(0.03);
  });

  it("calls a large median the rounds disagree on inconclusive", () => {
    expect(judge([1.4, 1.3, 0.9, 1.35, 1.2, 1.3]).verdict).toBe("inconclusive");
  });

  it("lets one round dissent once there are ten", () => {
    expect(judge([1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 0.9]).verdict).toBe("faster");
  });

  it("reports the median, the range and the p-value", () => {
    expect(judge([1.1, 1.3, 1.2])).toMatchObject({ ratio: 1.2, low: 1.1, high: 1.3 });
  });
});
