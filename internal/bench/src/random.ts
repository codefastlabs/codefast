/** A seeded order, so a run's scenario order can be replayed from the seed it records. */

/** Returns a deterministic generator of floats in `[0, 1)` (mulberry32). */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Returns a copy of `items` shuffled by `seed`; the same seed always gives the same order.
 *
 * @since 0.0.0
 */
export function shuffled<T>(items: ReadonlyArray<T>, seed: number): Array<T> {
  const random = seededRandom(seed);
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = copy[index] as T;
    copy[index] = copy[other] as T;
    copy[other] = held;
  }
  return copy;
}

/**
 * Returns `items` rotated left by `offset`, so each round can start with a different library.
 *
 * @since 0.0.0
 */
export function rotated<T>(items: ReadonlyArray<T>, offset: number): Array<T> {
  if (items.length === 0) {
    return [];
  }
  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}
