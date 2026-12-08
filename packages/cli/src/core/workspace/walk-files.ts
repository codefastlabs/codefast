import path from "node:path";

import type { Filesystem } from "#core/filesystem/filesystem";
import { defaultSkipDirectoryNames } from "#core/workspace/skip-directories";

/**
 * Every file under a root the predicate accepts, skipping build output, vendored trees and nested checkouts.
 *
 * @remarks A directory below the root holding a `.git` entry is another working tree (a `git worktree`
 * under `.claude/worktrees/`, a submodule, a cloned repo), so its files belong to that checkout, not this one.
 *
 * @since 0.10.0
 */
export function walkFiles(
  rootDirectoryPath: string,
  fs: Filesystem,
  shouldInclude: (filePath: string) => boolean,
): Array<string> {
  if (!fs.statSync(rootDirectoryPath).isDirectory()) {
    return shouldInclude(rootDirectoryPath) ? [rootDirectoryPath] : [];
  }
  const result: Array<string> = [];
  visitDirectory(result, rootDirectoryPath, fs, shouldInclude);
  return result;
}

function visitDirectory(
  result: Array<string>,
  directoryPath: string,
  fs: Filesystem,
  shouldInclude: (filePath: string) => boolean,
): void {
  for (const childName of fs.readdirSync(directoryPath)) {
    if (defaultSkipDirectoryNames.has(childName)) {
      continue;
    }
    const childPath = path.join(directoryPath, childName);
    if (fs.statSync(childPath).isDirectory()) {
      if (!fs.existsSync(path.join(childPath, ".git"))) {
        visitDirectory(result, childPath, fs, shouldInclude);
      }
    } else if (shouldInclude(childPath)) {
      result.push(childPath);
    }
  }
}
