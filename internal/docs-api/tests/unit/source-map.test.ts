import { decodeMappings } from "#source-map";

describe("decodeMappings", () => {
  it("keeps the source of each line's segments, accumulating deltas across lines", () => {
    // Line 0 maps to source 0 line 0; line 2 moves to line 3 (`G` is +3); line 3 to source 1, line 1 (`C` +1, `F` -2).
    expect(decodeMappings("AAAA;;AAGA;ACFA")).toEqual([
      [{ source: 0, sourceLine: 0 }],
      [],
      [{ source: 0, sourceLine: 3 }],
      [{ source: 1, sourceLine: 1 }],
    ]);
  });

  it("skips segments that carry no source", () => {
    expect(decodeMappings("A,AAAA")).toEqual([[{ source: 0, sourceLine: 0 }]]);
  });
});
