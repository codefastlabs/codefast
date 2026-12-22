import { getPercentage } from "#lib/percentage";

describe("getPercentage", () => {
  test.each([
    ["counts from min", 15, 10, 30, 25],
    ["handles a range below zero", -5, -10, 0, 50],
    ["clamps a value under the range", 5, 10, 30, 0],
    ["clamps a value over the range", 40, 10, 30, 100],
    ["swaps a reversed range", 15, 30, 10, 25],
    ["is zero for an empty range", 10, 10, 10, 0],
  ])("%s", (_case, value, min, max, percentage) => {
    expect(getPercentage(value, min, max)).toBe(percentage);
  });
});
