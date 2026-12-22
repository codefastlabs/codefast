// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { commandNames, commandPaths } from "#node/commands";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

describe("commandPaths", () => {
  it("lists the index, then one page per command in reference order", () => {
    const docsDir = mkdtempSync(path.join(tmpdir(), "docs-shell-commands-"));

    try {
      writeFileSync(
        path.join(docsDir, "commands.json"),
        JSON.stringify({ commands: [{ name: "exports:generate" }, { name: "audit" }], source: "src/commands.ts" }),
      );
      mkdirSync(path.join(docsDir, "captures"));

      expect(commandPaths(docsDir)).toEqual(["/commands", "/commands/exports-generate", "/commands/audit"]);
    } finally {
      rmSync(docsDir, { force: true, recursive: true });
    }
  });

  it("lists nothing for a package without a command reference", () => {
    expect(commandPaths(path.join(repoRoot, "packages/di/docs"))).toEqual([]);
  });

  it("reads the cli's committed reference", () => {
    expect(commandNames(path.join(repoRoot, "packages/cli/docs"))).toContain("audit:links");
  });
});
