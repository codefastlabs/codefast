import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * A scratch repository root; `files` maps paths from the root to their contents.
 */
export interface RepoFixture {
  readonly remove: () => void;
  readonly root: string;
}

export function writeRepoFixture(files: Readonly<Record<string, string>> = {}): RepoFixture {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), "docs-capture-")));

  for (const [relative, contents] of Object.entries(files)) {
    const file = path.join(root, relative);

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }

  return {
    remove: () => {
      rmSync(root, { force: true, recursive: true });
    },
    root,
  };
}
