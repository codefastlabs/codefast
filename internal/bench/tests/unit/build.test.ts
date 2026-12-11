import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { hashDirectory } from "#build";

function tree(files: Readonly<Record<string, string>>): string {
  const directory = mkdtempSync(join(tmpdir(), "bench-hash-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(directory, path, ".."), { recursive: true });
    writeFileSync(join(directory, path), content);
  }
  return directory;
}

describe("hashDirectory", () => {
  it("matches for identical trees and tells a changed path or content apart", () => {
    const files = { "a.js": "1", "nested/b.js": "2" };
    expect(hashDirectory(tree(files))).toBe(hashDirectory(tree(files)));
    expect(hashDirectory(tree({ ...files, "a.js": "3" }))).not.toBe(hashDirectory(tree(files)));
    expect(hashDirectory(tree({ "c.js": "1", "nested/b.js": "2" }))).not.toBe(hashDirectory(tree(files)));
  });
});
