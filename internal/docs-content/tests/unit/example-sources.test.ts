import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readExample } from "#example-sources";

const SOURCE = [
  'import { token } from "@codefast/di";',
  "",
  "function main(): void {",
  "  // #region setup",
  '  const greeting = token<string>("greeting");',
  "  console.log(greeting);",
  "  // #endregion",
  "}",
  "",
  "main();",
  "",
].join("\n");

describe("readExample", () => {
  let examplesDir: string;

  beforeEach(() => {
    examplesDir = mkdtempSync(path.join(tmpdir(), "docs-content-examples-"));
    mkdirSync(path.join(examplesDir, "01-first"));
    writeFileSync(path.join(examplesDir, "01-first", "main.ts"), SOURCE);
    writeFileSync(path.join(examplesDir, "01-first", "output.txt"), "\n  greeting\n");
  });

  afterEach(() => {
    rmSync(examplesDir, { force: true, recursive: true });
  });

  it("shows the whole file without its region markers", () => {
    const example = readExample(examplesDir, "01-first", path.dirname(examplesDir));

    expect(example.code).not.toContain("#region");
    expect(example.code).not.toContain("#endregion");
    expect(example.code).toContain('const greeting = token<string>("greeting");');
    expect(example.output).toBe("  greeting");
  });

  it("shows a region dedented", () => {
    const example = readExample(examplesDir, "01-first", path.dirname(examplesDir), "setup");

    expect(example.code).toBe('const greeting = token<string>("greeting");\nconsole.log(greeting);');
    expect(example.region).toBe("setup");
  });

  it("fails on a region the file does not mark", () => {
    expect(() => readExample(examplesDir, "01-first", path.dirname(examplesDir), "missing")).toThrow(/missing/);
  });
});
