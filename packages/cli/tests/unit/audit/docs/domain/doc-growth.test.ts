import { describe, expect, it } from "vitest";

import { derivedDocGrowth, totalGrowth } from "#audit/docs/domain/doc-growth";

describe("derivedDocGrowth", () => {
  it("reads each derived doc's net lines, passing over binaries and every other file", () => {
    const numstat = [
      "30\t5\tpackages/di/README.md",
      "2\t10\tpackages/di/ARCHITECTURE.md",
      "100\t0\tpackages/di/spec/binding.md",
      "50\t0\tpackages/di/src/index.ts",
      "-\t-\tpackages/di/examples/diagram.png",
      "",
    ].join("\n");

    expect(derivedDocGrowth(numstat)).toStrictEqual([
      { file: "packages/di/README.md", netLines: 25 },
      { file: "packages/di/ARCHITECTURE.md", netLines: -8 },
    ]);
  });
});

describe("totalGrowth", () => {
  it("sums the net lines and names the doc that grew most", () => {
    expect(
      totalGrowth([
        { file: "a/README.md", netLines: 25 },
        { file: "b/README.md", netLines: 40 },
        { file: "c/README.md", netLines: -8 },
      ]),
    ).toStrictEqual({ netLines: 57, largest: { file: "b/README.md", netLines: 40 } });
    expect(totalGrowth([])).toStrictEqual({ netLines: 0, largest: undefined });
  });
});
