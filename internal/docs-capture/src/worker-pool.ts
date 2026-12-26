/**
 * Runs `run` over `items`, `size` at a time and at least one, and returns the results in the order of the items.
 *
 * @since 0.0.2
 */
export async function mapInPool<Item, Result>(
  items: ReadonlyArray<Item>,
  size: number,
  run: (item: Item, index: number) => Promise<Result>,
): Promise<Array<Result>> {
  const results: Array<Result> = [];
  const queue = items.entries();

  await Promise.all(
    Array.from({ length: Math.max(1, size) }, async () => {
      for (const [index, item] of queue) {
        results[index] = await run(item, index);
      }
    }),
  );

  return results;
}
