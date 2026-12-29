/**
 * One move of a wheel or of a trackpad, as its event describes it.
 */
type WheelMove = Pick<WheelEvent, "deltaMode" | "deltaY" | "timeStamp">;

/**
 * Returns what a move does to a number: raises it by one step, lowers it by one, or leaves it.
 *
 * @since 0.20.0
 */
type WheelReader = (move: WheelMove) => -1 | 0 | 1;

/**
 * How far one notch of a mouse wheel takes a page, in each unit that a browser counts in: pixels, lines and pages.
 */
const NOTCH_SIZES: ReadonlyArray<number> = [100, 3, 1];

/**
 * The part of that distance which can still be a notch. macOS makes the notches of a slow wheel this short.
 */
const SHORTEST_NOTCH = 0.02;

/**
 * The least time between two notches of a slow wheel, in milliseconds. The moves of a trackpad follow each other faster.
 */
const NOTCH_PAUSE_MS = 50;

/**
 * Creates a reader that turns the moves of a wheel into steps: one for each notch, however far and in however many
 * parts it comes. The moves of a trackpad, which has no notches, add up to one.
 *
 * @since 0.20.0
 */
function createWheelReader(): WheelReader {
  let direction = 0;
  // In notches, since the last step. It is below zero while the rest of a notch that made its step is still to come.
  let distance = 0;
  let lastTime = Number.NEGATIVE_INFINITY;

  return ({ deltaMode, deltaY, timeStamp }) => {
    const turn = Math.abs(deltaY) / (NOTCH_SIZES[deltaMode] ?? 1);
    const isAfterPause = timeStamp - lastTime > NOTCH_PAUSE_MS;

    if (Math.sign(deltaY) !== direction) {
      distance = 0;
    } else if (isAfterPause) {
      distance = Math.max(distance, 0);
    }

    direction = Math.sign(deltaY);
    distance += turn;
    lastTime = timeStamp;

    // The nearest whole notch counts, since a notch is shorter on a zoomed page and longer in some browsers.
    if (distance < 0.5 && !(isAfterPause && turn >= SHORTEST_NOTCH)) {
      return 0;
    }

    distance = Math.min(distance - 1, 0);

    return deltaY < 0 ? 1 : -1;
  };
}

export { createWheelReader };
export type { WheelReader };
