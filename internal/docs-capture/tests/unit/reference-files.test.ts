import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { readCommandCaptures, readCommandReference, readPresetReference } from "#reference-files";

const repoRoot = path.resolve(import.meta.dirname, "../../../..");

let docsDir = "";

beforeEach(() => {
  docsDir = mkdtempSync(path.join(tmpdir(), "docs-capture-reference-"));
});

afterEach(() => {
  rmSync(docsDir, { force: true, recursive: true });
});

describe("what a docs site reads", () => {
  it("is nothing for a package that captures nothing", () => {
    expect(readCommandReference(docsDir)).toBeUndefined();
    expect(readPresetReference(docsDir)).toBeUndefined();
    expect(readCommandCaptures(docsDir)).toEqual({ data: {}, files: [] });
  });

  it("is each captured run by its file name, without the list of runs that is written by hand", () => {
    const capture = { args: ["audit"], exitCode: 0, output: "clean" };

    mkdirSync(path.join(docsDir, "captures"));
    writeFileSync(path.join(docsDir, "captures", "runs.json"), "{}");
    writeFileSync(path.join(docsDir, "captures", "audit.json"), JSON.stringify(capture));

    expect(readCommandCaptures(docsDir)).toEqual({
      data: { audit: capture },
      files: [path.join(docsDir, "captures", "audit.json")],
    });
  });

  it("is what the generators committed, with the file to watch", () => {
    const cli = path.join(repoRoot, "packages/cli/docs");
    const presets = path.join(repoRoot, "packages/typescript-config/docs");

    expect(readCommandReference(cli)?.data.commands.map((command) => command.name)).toContain("audit:links");
    expect(readCommandReference(cli)?.files).toEqual([path.join(cli, "commands.json")]);
    expect(readCommandCaptures(cli).data["audit-links"]?.args).toEqual(["audit:links"]);
    expect(readPresetReference(presets)?.data.presets.map((preset) => preset.name)).toContain("library");
    expect(readPresetReference(presets)?.files).toEqual([path.join(presets, "presets.json")]);
  });
});
