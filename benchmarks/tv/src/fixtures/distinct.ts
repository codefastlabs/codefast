/**
 * Streams of selections no two of which resolve to the same classes, long enough that no library's caches hold one
 * cycle: every call computes, as a component fed ever-new data does.
 */

import type { Props } from "#library";

/**
 * The selections a `miss` row walks through; more than any per-selection or merge cache in the suite holds.
 *
 * @since 0.11.2
 */
export const MISS_STREAM_LENGTH = 20_000;

/** A small seeded generator, so every library walks the same stream in the same order. */
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 2 ** 32;
  };
}

/**
 * Returns `count` selections of `config`'s variants, each naming a value on every axis, no two producing the same class
 * text, in a seeded order.
 *
 * @throws Error when the variants cannot produce `count` distinct selections.
 *
 * @since 0.11.2
 */
export function distinctSelections(config: { readonly variants: object }, count: number, seed = 1): Array<Props> {
  // One value per distinct class text on each axis, so distinct selections are distinct class strings.
  const axes = Object.entries(config.variants as Record<string, Record<string, unknown>>).map(([name, values]) => {
    const byText = new Map<string, string>();
    for (const [value, classes] of Object.entries(values)) {
      const text = JSON.stringify(classes);
      if (!byText.has(text)) {
        byText.set(text, value);
      }
    }
    return { name, values: [...byText.values()] };
  });
  const total = axes.reduce((product, axis) => product * axis.values.length, 1);
  if (total < count) {
    throw new Error(`The variants make ${String(total)} distinct selections, fewer than ${String(count)}`);
  }
  const indices = Array.from({ length: total }, (_, index) => index);
  const next = random(seed);
  for (let index = total - 1; index > 0; index -= 1) {
    const other = Math.floor(next() * (index + 1));
    [indices[index], indices[other]] = [indices[other] ?? 0, indices[index] ?? 0];
  }
  return indices.slice(0, count).map((index) => {
    const selection: Record<string, string> = {};
    let rest = index;
    for (const axis of axes) {
      selection[axis.name] = axis.values[rest % axis.values.length] ?? "";
      rest = Math.floor(rest / axis.values.length);
    }
    return selection;
  });
}
