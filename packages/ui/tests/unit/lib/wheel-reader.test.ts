import { createWheelReader } from "#lib/wheel-reader";

/**
 * Reads moves that follow each other by the milliseconds given, in pixels unless the unit says otherwise.
 */
function readMoves(
  distances: ReadonlyArray<number>,
  gap: number,
  deltaMode: number = WheelEvent.DOM_DELTA_PIXEL,
): Array<-1 | 0 | 1> {
  const readWheel = createWheelReader();

  return distances.map((deltaY, index) => readWheel({ deltaMode, deltaY, timeStamp: 1000 + index * gap }));
}

/**
 * Moves of one distance, as often as given.
 */
function repeat(distance: number, times: number): Array<number> {
  return Array.from({ length: times }, () => distance);
}

describe("createWheelReader", () => {
  test("raises the number on a turn up and lowers it on a turn down", () => {
    expect(readMoves([-100, 100], 200)).toEqual([1, -1]);
  });

  describe("makes one step of a notch", () => {
    test.each([
      ["in pixels", repeat(100, 3), WheelEvent.DOM_DELTA_PIXEL],
      ["in pixels, on a zoomed page", repeat(67, 3), WheelEvent.DOM_DELTA_PIXEL],
      ["in lines", repeat(3, 3), WheelEvent.DOM_DELTA_LINE],
      ["in lines, one for each notch", repeat(1, 3), WheelEvent.DOM_DELTA_LINE],
      ["in pages", repeat(1, 3), WheelEvent.DOM_DELTA_PAGE],
      ["of a few pixels, as macOS sends a slow one", repeat(4, 3), WheelEvent.DOM_DELTA_PIXEL],
      ["of a part of a line, as Firefox sends a slow one on macOS", repeat(0.1, 3), WheelEvent.DOM_DELTA_LINE],
    ])("%s", (_, distances, deltaMode) => {
      expect(readMoves(distances, 200, deltaMode)).toEqual([-1, -1, -1]);
    });

    test("when they follow fast", () => {
      expect(readMoves(repeat(100, 5), 10)).toEqual([-1, -1, -1, -1, -1]);
    });

    test("that arrives in parts, at once and not again", () => {
      const readWheel = createWheelReader();
      const readNotch = (start: number): Array<number> =>
        repeat(12.5, 8).map((deltaY, index) =>
          readWheel({ deltaMode: WheelEvent.DOM_DELTA_PIXEL, deltaY, timeStamp: start + index * 8 }),
        );

      expect(readNotch(1000)).toEqual([-1, 0, 0, 0, 0, 0, 0, 0]);
      expect(readNotch(2000)).toEqual([-1, 0, 0, 0, 0, 0, 0, 0]);
    });
  });

  describe("adds up the moves of a trackpad", () => {
    const countSteps = (distances: ReadonlyArray<number>, gap: number): number =>
      readMoves(distances, gap).filter((step) => step !== 0).length;

    test("to as many steps as the notches they are as long as", () => {
      expect(countSteps(repeat(4, 20), 16)).toBe(1);
      expect(countSteps(repeat(4, 75), 16)).toBe(3);
    });

    test("also when a finger is so slow that they come with pauses", () => {
      expect(countSteps(repeat(1, 40), 100)).toBe(0);
      expect(countSteps(repeat(1, 60), 100)).toBe(1);
    });

    test("from the start once they turn back", () => {
      const down = repeat(1, 45);
      const up = repeat(-1, 45);

      expect(countSteps([...down, ...up, ...down], 16)).toBe(0);
      expect(countSteps([...down, ...down], 16)).toBe(1);
    });

    test("from the start after a notch, not from what the notch had left to come", () => {
      const readWheel = createWheelReader();
      const read = (deltaY: number, timeStamp: number): number =>
        readWheel({ deltaMode: WheelEvent.DOM_DELTA_PIXEL, deltaY, timeStamp });

      expect(read(4, 1000)).toBe(-1);

      const steps = repeat(1, 60).map((deltaY, index) => read(deltaY, 2000 + index * 16));

      expect(steps.filter((step) => step !== 0)).toHaveLength(1);
    });
  });
});
