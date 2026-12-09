/**
 * The id source the examples inject wherever they mint an identifier, so every run prints the same output.
 *
 * @remarks
 * Ids look random but come from a pseudo-random generator with a fixed seed: the same seed hands out the same ids, in
 * the same order, on every run.
 */

import { token } from "@codefast/di";

// ── Id source ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Mints identifiers in place of `randomUUID()`, `randomBytes()` and `Math.random()`. */
export interface IdSource {
  /** A `prefix` followed by `bytes` pseudo-random bytes in hex. */
  next(prefix: string, bytes?: number): string;
  /** A pseudo-random number in `[0, 1)`. */
  fraction(): number;
}

/** The token the examples bind their id source to. */
export const IdSourceToken = token<IdSource>("examples:IdSource");

/** An id source driven by mulberry32, a small seeded generator; never use it for secrets. */
export class SeededIdSource implements IdSource {
  #state: number;

  constructor(seed = 0x5eed) {
    this.#state = seed >>> 0;
  }

  next(prefix: string, bytes = 8): string {
    let hex = "";

    for (let index = 0; index < bytes; index += 1) {
      hex += Math.floor(this.fraction() * 256)
        .toString(16)
        .padStart(2, "0");
    }

    return `${prefix}${hex}`;
  }

  fraction(): number {
    this.#state = (this.#state + 0x6d2b79f5) >>> 0;

    let mixed = this.#state;

    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  }
}
