import { describe, expect, it } from "vitest";

import { rotated, shuffled } from "#random";

describe("shuffled", () => {
  it("gives the same order for the same seed and keeps every item", () => {
    const items = ["a", "b", "c", "d", "e", "f"];
    expect(shuffled(items, 7)).toEqual(shuffled(items, 7));
    expect([...shuffled(items, 7)].sort()).toEqual(items);
  });

  it("gives a different order for another seed", () => {
    const items = Array.from({ length: 20 }, (_, index) => index);
    expect(shuffled(items, 1)).not.toEqual(shuffled(items, 2));
  });

  it("leaves its input untouched", () => {
    const items = [1, 2, 3];
    shuffled(items, 3);
    expect(items).toEqual([1, 2, 3]);
  });
});

describe("rotated", () => {
  it("starts at the offset, wrapping around", () => {
    expect(rotated([1, 2, 3], 0)).toEqual([1, 2, 3]);
    expect(rotated([1, 2, 3], 1)).toEqual([2, 3, 1]);
    expect(rotated([1, 2, 3], 4)).toEqual([2, 3, 1]);
  });

  it("returns nothing for nothing", () => {
    expect(rotated([], 2)).toEqual([]);
  });
});
