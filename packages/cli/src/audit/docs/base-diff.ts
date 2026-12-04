import { execFileSync } from "node:child_process";
import path from "node:path";

import type { DocGrowth } from "#audit/docs/domain/doc-growth";
import { derivedDocGrowth } from "#audit/docs/domain/doc-growth";
import { isDerivedDoc } from "#audit/docs/domain/doc-zones";
import { AppError, messageFrom } from "#core/errors";
import type { Filesystem } from "#core/filesystem/filesystem";
import type { Result } from "#core/result";
import { err, ok } from "#core/result";

// Unquoted paths keep a non-ASCII name matchable, and git's own stderr stays out of the report.
function git(rootDir: string, args: ReadonlyArray<string>): string {
  return execFileSync("git", ["-c", "core.quotePath=false", ...args], {
    cwd: rootDir,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * Reads how much each derived doc under a path grew between a base ref and the working tree, untracked docs counted
 * whole.
 *
 * @since 0.17.0
 */
export function readDerivedDocGrowth(
  fs: Filesystem,
  input: { readonly rootDir: string; readonly base: string; readonly pathspec: string },
): Result<Array<DocGrowth>, AppError> {
  const { rootDir, base, pathspec } = input;
  // A ref spelled like an option would reach git as one.
  if (base.startsWith("-")) {
    return err(new AppError("VALIDATION_ERROR", `--base takes a git ref, not ${base}`));
  }
  try {
    const numstat = git(rootDir, ["diff", "--numstat", "--no-renames", "--relative", base, "--", pathspec]);
    const untracked = git(rootDir, ["ls-files", "--others", "--exclude-standard", "--", pathspec])
      .split("\n")
      .filter((file) => isDerivedDoc(file))
      .map((file) => {
        const content = fs.readFileSync(path.join(rootDir, file), "utf8");
        const netLines = content === "" ? 0 : content.split("\n").length - (content.endsWith("\n") ? 1 : 0);
        return { file, netLines };
      });
    return ok([...derivedDocGrowth(numstat), ...untracked]);
  } catch (caughtError: unknown) {
    return err(
      new AppError(
        "INFRA_FAILURE",
        `Could not diff the docs against ${base}: ${messageFrom(caughtError)}`,
        caughtError,
      ),
    );
  }
}
