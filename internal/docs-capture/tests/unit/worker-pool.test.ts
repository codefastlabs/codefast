import { setTimeout as wait } from "node:timers/promises";

import { mapInPool } from "#worker-pool";

/** Runs five items, the later ones faster, and notes the most that ran at once. */
async function run(size: number): Promise<{ atOnce: number; results: Array<string> }> {
  let atOnce = 0;
  let running = 0;

  const results = await mapInPool([5, 4, 3, 2, 1], size, async (item, index) => {
    running += 1;
    atOnce = Math.max(atOnce, running);
    await wait(item);
    running -= 1;

    return `${String(index)}: ${String(item)}`;
  });

  return { atOnce, results };
}

describe("mapInPool", () => {
  it("runs as many items at once as it is told, and at least one, and keeps their order", async () => {
    const results = ["0: 5", "1: 4", "2: 3", "3: 2", "4: 1"];

    expect(await run(2)).toEqual({ atOnce: 2, results });
    expect(await run(0)).toEqual({ atOnce: 1, results });
  });

  it("fails when an item does", async () => {
    await expect(mapInPool([1, 2], 2, (item) => Promise.reject(new Error(`item ${String(item)}`)))).rejects.toThrow(
      "item 1",
    );
  });
});
