import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { changelogMarksBreaking, readPalette, readSiteParts } from "#node/package-metadata";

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

describe("readSiteParts", () => {
  let dir = "";

  function add(...files: ReadonlyArray<string>): void {
    for (const file of files) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), "");
    }
  }

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "docs-shell-package-"));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it("adds a section with the data or the pages it is made of, and with nothing else", () => {
    add("docs/en/index.mdx", "docs/en/guides/index.mdx");
    expect(readSiteParts(dir).sections).toEqual(["guides"]);

    add("docs/api.json");
    expect(readSiteParts(dir).sections).toEqual(["guides", "api"]);

    add("docs/presets.json", "docs/commands.json", "docs/en/components/form/select.mdx", "docs/en/examples/index.mdx");
    expect(readSiteParts(dir).sections).toEqual(["guides", "examples", "components", "commands", "presets", "api"]);
  });

  it("gives a folder of pages no section without its index, which the section opens", () => {
    add("docs/en/guides/first.mdx");

    expect(readSiteParts(dir).sections).toEqual([]);
  });

  it("lists the records the folder has in one order, and `spec` only as a folder", () => {
    add("CHANGELOG.md", "README.md", "LICENSE", "spec");
    expect(readSiteParts(dir).records).toEqual(["README.md", "CHANGELOG.md"]);

    rmSync(path.join(dir, "spec"));
    add("spec/rules.md", "ARCHITECTURE.md", "DECISIONS.md");
    expect(readSiteParts(dir).records).toEqual([
      "README.md",
      "DECISIONS.md",
      "ARCHITECTURE.md",
      "spec/",
      "CHANGELOG.md",
    ]);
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

  it("drops an unclosed comment to the end in one pass, however many openers it holds", () => {
    const palette = readPalette("sky", `${LIGHT}\n/*${"a/*".repeat(100_000)}`);

    expect(palette.light.primary).toBe("oklch(0.5 0.2 240)");
  });

  it("reads no value out of a comment", () => {
    const palette = readPalette(
      "sky",
      ":root {\n  --primary: oklch(0.5 0.2 240) /* note */;\n  /* --primary: pink; */\n  --primary-foreground: oklch(0.98 0 0);\n  --ring: oklch(0.7 0.1 240);\n}",
    );

    expect(palette.light.primary).toBe("oklch(0.5 0.2 240)");
  });

  it("takes only a rule whose selector opens the line for :root and .dark", () => {
    const palette = readPalette(
      "sky",
      `html:root {\n  --primary: pink;\n}\n:root.dark {\n  --primary: navy;\n}\n${LIGHT}\n.dark {\n  --primary: oklch(0.6 0.2 240);\n}`,
    );

    expect(palette.light.primary).toBe("oklch(0.5 0.2 240)");
    expect(palette.dark.primary).toBe("oklch(0.6 0.2 240)");
  });

  it("reads every theme the ui package ships as oklch values", () => {
    const dir = path.resolve(import.meta.dirname, "../../../../../packages/ui/src/css/themes");
    const files = readdirSync(dir).filter((file) => file.endsWith(".css"));

    const values = files.flatMap((file) => {
      const { dark, light } = readPalette(file, readFileSync(path.join(dir, file), "utf8"));

      return [...Object.values(light), ...Object.values(dark)].map((value) => ({ file, value }));
    });

    expect(files.length).toBeGreaterThan(0);
    expect(values.filter(({ value }) => !/^oklch\([^)]*\)$/.test(value))).toEqual([]);
  });
});
