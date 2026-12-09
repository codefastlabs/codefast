import { changelogMarksBreaking, readPalette } from "#node/package-metadata";

const CHANGELOG = `# @codefast/example

## 0.3.0

### Minor Changes

- abc123: **Breaking:** \`resolve\` throws on a missing token.

## 0.2.1

### Patch Changes

- def456: Fixes a typo.

## 0.2.0

- **Breaking:** an older break.
`;

describe("changelogMarksBreaking", () => {
  it("finds a breaking mark in the version's own entry", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.3.0")).toBe(true);
  });

  it("stops at the next version's heading", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.2.1")).toBe(false);
  });

  it("reads the last entry to the end of the file", () => {
    expect(changelogMarksBreaking(CHANGELOG, "0.2.0")).toBe(true);
  });

  it("is false for a version with no entry", () => {
    expect(changelogMarksBreaking(CHANGELOG, "9.9.9")).toBe(false);
  });
});

describe("readPalette", () => {
  const LIGHT =
    ":root {\n  --primary: oklch(0.5 0.2 240);\n  --primary-foreground: oklch(0.98 0 0);\n  --ring: oklch(0.7 0.1 240);\n}";

  it("reads the hue tokens of the light and dark blocks", () => {
    const palette = readPalette(
      "sky",
      `${LIGHT}\n.dark {\n  --primary: oklch(0.6 0.2 240);\n  --primary-foreground: oklch(0.1 0 0);\n  --ring: oklch(0.4 0.1 240);\n}`,
    );

    expect(palette).toEqual({
      dark: { primary: "oklch(0.6 0.2 240)", primaryForeground: "oklch(0.1 0 0)", ring: "oklch(0.4 0.1 240)" },
      id: "sky",
      light: { primary: "oklch(0.5 0.2 240)", primaryForeground: "oklch(0.98 0 0)", ring: "oklch(0.7 0.1 240)" },
    });
  });

  it("falls back to the light tokens a dark block leaves out", () => {
    expect(readPalette("sky", LIGHT).dark).toEqual(readPalette("sky", LIGHT).light);
  });

  it("throws when the light block lacks a hue token", () => {
    expect(() => readPalette("sky", ":root { --primary: red; }")).toThrow(/theme "sky"/);
  });
});
