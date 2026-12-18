/** Builds the subject: from the working tree before every run, and from a git ref for the base side of `ab`. */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

function run(command: string, args: ReadonlyArray<string>, cwd: string, input?: Buffer): Buffer {
  const result = spawnSync(command, args, {
    cwd,
    input,
    maxBuffer: 1024 * 1024 * 1024,
    stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
  });
  if (result.error !== undefined) {
    throw new Error(`${command} could not be run: ${result.error.message}`, { cause: result.error });
  }
  if (result.status !== 0) {
    const output = `${result.stderr.toString()}${result.stdout.toString()}`.trim();
    throw new Error(`${command} ${args.join(" ")} failed in ${cwd}:\n${output}`);
  }
  return result.stdout;
}

/**
 * Builds the subject's working tree with its own `build` script.
 *
 * @since 0.0.0
 */
export function buildWorkingTree(packageName: string, cwd: string): void {
  run("pnpm", ["--filter", packageName, "build"], cwd);
}

/**
 * Extracts the subject's directory at `ref` and builds it, unless that commit is already built; returns the build's
 * directory, whose `dist/` stands in for the working tree's.
 *
 * @remarks The copy lives under the subject's own `node_modules/`, which every tool already ignores, so the build
 * resolves its dependencies and its tools exactly as the working tree does, and nothing tracked is touched.
 *
 * @since 0.0.0
 */
export function buildRef(
  packageDirectory: string,
  ref: string,
): { readonly commit: string; readonly directory: string } {
  const commit = run("git", ["rev-parse", "--verify", `${ref}^{commit}`], packageDirectory)
    .toString()
    .trim();
  const root = run("git", ["rev-parse", "--show-toplevel"], packageDirectory).toString().trim();
  const directory = join(packageDirectory, "node_modules", ".bench-ab", commit);
  // Written only after a build succeeds, so a build cut short is redone rather than reused.
  const marker = join(directory, ".bench-ab-built");
  if (existsSync(marker)) {
    return { commit, directory };
  }
  rmSync(directory, { recursive: true, force: true });
  mkdirSync(directory, { recursive: true });
  const path = relative(root, packageDirectory).split(sep).join("/");
  const archive = run("git", ["archive", "--format=tar", commit, "--", path], root);
  run("tar", ["-x", "-C", directory, `--strip-components=${String(path.split("/").length)}`], root, archive);
  try {
    run(process.execPath, ["--run", "build"], directory);
    writeFileSync(marker, `${commit}\n`);
  } catch (error) {
    rmSync(directory, { recursive: true, force: true });
    throw error;
  }
  return { commit, directory };
}

/**
 * Returns a digest of every file under `directory`, by relative path and content, so two builds can be told apart
 * without diffing them.
 *
 * @since 0.0.0
 */
export function hashDirectory(directory: string): string {
  const hash = createHash("sha256");
  const paths = readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((path) => statSync(join(directory, path)).isFile())
    .map((path) => path.split(sep).join("/"))
    .sort();
  for (const path of paths) {
    hash.update(`${path}\0`);
    hash.update(readFileSync(join(directory, path)));
    hash.update("\0");
  }
  return hash.digest("hex");
}
