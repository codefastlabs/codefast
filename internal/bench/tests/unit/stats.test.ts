import { describe, expect, it } from "vitest";

import { geomean, median, spread } from "#stats";

describe("median", () => {
  it("takes the middle of an odd count and the mean of the middle two of an even one", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("refuses no values", () => {
    expect(() => median([])).toThrow("median of no values");
  });
});

describe("geomean", () => {
  it("is the nth root of the product", () => {
    expect(geomean([2, 8])).toBeCloseTo(4);
  });

  it("refuses no values", () => {
    expect(() => geomean([])).toThrow("geomean of no values");
  });
});

describe("spread", () => {
  it("is the range over the median", () => {
    expect(spread([90, 100, 110])).toBeCloseTo(0.2);
  });

  it("is zero for one value", () => {
    expect(spread([5])).toBe(0);
  });
});
