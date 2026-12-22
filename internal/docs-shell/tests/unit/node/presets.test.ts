// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { presetPaths } from "#node/presets";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

describe("presetPaths", () => {
  it("lists the index, then one page per preset in reference order", () => {
    const docsDir = mkdtempSync(path.join(tmpdir(), "docs-shell-presets-"));

    try {
      writeFileSync(
        path.join(docsDir, "presets.json"),
        JSON.stringify({ presets: [{ name: "library" }, { name: "library-build" }], source: "package.json" }),
      );

      expect(presetPaths(docsDir)).toEqual(["/presets", "/presets/library", "/presets/library-build"]);
    } finally {
      rmSync(docsDir, { force: true, recursive: true });
    }
  });

  it("lists nothing for a package without a preset reference", () => {
    expect(presetPaths(path.join(repoRoot, "packages/di/docs"))).toEqual([]);
  });

  it("reads typescript-config's committed reference", () => {
    expect(presetPaths(path.join(repoRoot, "packages/typescript-config/docs"))).toContain("/presets/library");
  });
});
