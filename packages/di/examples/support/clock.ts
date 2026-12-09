/**
 * The clock the examples inject wherever they read the time, so every run prints the same output.
 *
 * @remarks
 * Time starts at a fixed instant and moves only when an example sleeps. Sleeps wake in order of their wake time, ties
 * in the order they began, one at a time and with no real timer, so concurrent work interleaves the same way on every
 * run and no example waits on the wall clock.
 */

import { token } from "@codefast/di";

// ── Clock ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The time source an example's services depend on instead of `Date.now()` and `new Date()`. */
export interface Clock {
  /** Milliseconds since the Unix epoch. */
  now(): number;
  /** The current instant as a `Date`. */
  date(): Date;
  /** Resolves after `ms` milliseconds have passed on this clock. */
  sleep(ms: number): Promise<void>;
}

/** The token the examples bind their clock to. */
export const ClockToken = token<Clock>("examples:Clock");

/** The instant every example's clock starts at. */
const START = Date.parse("2026-01-05T09:00:00.000Z");

/** A clock that starts at a fixed instant and moves only when the earliest pending sleep wakes. */
export class SimulatedClock implements Clock {
  #now: number;
  #sequence = 0;
  #wakeScheduled = false;
  readonly #sleepers: Array<{ readonly wakeAt: number; readonly sequence: number; readonly wake: () => void }> = [];

  constructor(start: number = START) {
    this.#now = start;
  }

  now(): number {
    return this.#now;
  }

  date(): Date {
    return new Date(this.#now);
  }

  sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.#sleepers.push({ sequence: this.#sequence++, wake: resolve, wakeAt: this.#now + Math.max(0, ms) });
      this.#scheduleWake();
    });
  }

  // Wakes one sleeper per macrotask, so the work it resumes settles before the clock moves again.
  #scheduleWake(): void {
    if (this.#wakeScheduled) {
      return;
    }

    this.#wakeScheduled = true;
    setImmediate(() => {
      this.#wakeScheduled = false;
      this.#wakeEarliest();
    });
  }

  #wakeEarliest(): void {
    let earliest = 0;

    for (let index = 1; index < this.#sleepers.length; index += 1) {
      const candidate = this.#sleepers[index]!;
      const current = this.#sleepers[earliest]!;

      if (
        candidate.wakeAt < current.wakeAt ||
        (candidate.wakeAt === current.wakeAt && candidate.sequence < current.sequence)
      ) {
        earliest = index;
      }
    }

    const [sleeper] = this.#sleepers.splice(earliest, 1);

    if (sleeper === undefined) {
      return;
    }

    this.#now = Math.max(this.#now, sleeper.wakeAt);
    sleeper.wake();

    if (this.#sleepers.length > 0) {
      this.#scheduleWake();
    }
  }
}
