import path from "node:path";

import type { Filesystem } from "#core/filesystem/filesystem";
import { defaultSkipDirectoryNames } from "#core/workspace/skip-directories";

/**
 * Every file under a root the predicate accepts, skipping build output, vendored trees, nested checkouts and symlinks.
 *
 * @remarks A directory below the root holding a `.git` entry is another working tree (a `git worktree`
 * under `.claude/worktrees/`, a submodule, a cloned repo), so its files belong to that checkout, not this one. A
 * symlink is not followed: its target is either walked at its own path or lies outside this tree, such as a skill
 * that pnpm links from `node_modules` into `.claude/skills/`.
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
  visitDirectory(result, rootDirectoryPath, fs.canonicalPathSync(rootDirectoryPath), fs, shouldInclude);
  return result;
}

function visitDirectory(
  result: Array<string>,
  directoryPath: string,
  canonicalDirectoryPath: string,
  fs: Filesystem,
  shouldInclude: (filePath: string) => boolean,
): void {
  for (const childName of fs.readdirSync(directoryPath)) {
    if (defaultSkipDirectoryNames.has(childName)) {
      continue;
    }
    const childPath = path.join(directoryPath, childName);
    const canonicalChildPath = path.join(canonicalDirectoryPath, childName);
    if (fs.canonicalPathSync(childPath) !== canonicalChildPath) {
      continue;
    }
    if (fs.statSync(childPath).isDirectory()) {
      if (!fs.existsSync(path.join(childPath, ".git"))) {
        visitDirectory(result, childPath, canonicalChildPath, fs, shouldInclude);
      }
    } else if (shouldInclude(childPath)) {
      result.push(childPath);
    }
  }
}
