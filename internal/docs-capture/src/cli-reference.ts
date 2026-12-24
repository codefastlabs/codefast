import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describeCommands } from "@codefast/cli";
import type { CommandDescription } from "@codefast/cli";

import type { CapturedFile, CaptureTarget } from "#capture";

/**
 * The command reference a cli site renders, as `docs-capture` writes it beside the site's pages.
 *
 * @since 0.0.1
 */
export interface CommandReference {
  /** The file the CLI registers its commands in, from the repository root. */
  readonly source: string;
  readonly commands: ReadonlyArray<CommandDescription & { readonly source: string }>;
}

/**
 * The sample project the cli captures run over, and the command lines they run.
 *
 * @since 0.0.1
 */
export interface CaptureRuns {
  /** The project's root, an absolute path the reports name; it exists only in memory. */
  readonly root: string;
  /** The project's files by path from its root. */
  readonly files: Readonly<Record<string, string>>;
  /** Each run's arguments after `codefast`. */
  readonly runs: ReadonlyArray<ReadonlyArray<string>>;
}

/**
 * One captured run, as committed: the command line, its exit code and everything it printed, in order.
 *
 * @since 0.0.1
 */
export interface CommandCapture {
  readonly args: ReadonlyArray<string>;
  readonly exitCode: number;
  readonly output: string;
}

/**
 * The file in a cli capture folder that lists the sample project and the runs.
 *
 * @since 0.0.1
 */
export const CAPTURE_RUNS_FILE = "runs.json";

/**
 * The file name a run's capture is written to: its arguments, lower-cased, with every other character run a hyphen.
 *
 * @since 0.0.1
 */
export function captureFileName(args: ReadonlyArray<string>): string {
  return `${args
    .join(" ")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")}.json`;
}

/**
 * The source file a command's spec lives in, from the package root, by the CLI's layout: `audit:<name>` in
 * `src/audit/<name>/`, any other `<area>:<verb>` or bare `<area>` in `src/<area>/`.
 *
 * @since 0.0.1
 */
export function commandSourcePath(name: string): string {
  const [area = name, verb] = name.split(":");

  return area === "audit" && verb !== undefined ? `src/audit/${verb}/command.ts` : `src/${area}/command.ts`;
}

// The module `runCli` builds its program from and `describeCommands()` reads.
const REGISTRY_SOURCE = "src/commands.ts";

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/**
 * Options for {@link cliCommands} and {@link cliCaptures}.
 *
 * @since 0.0.1
 */
export interface CliReferenceOptions {
  /** The cli package, from the repository root, such as `packages/cli`. */
  readonly packageDir: string;
}

/**
 * A capture target that writes `docs/commands.json` from `describeCommands()`, each command with the source file of
 * its spec.
 *
 * @throws When a command's spec is not where {@link commandSourcePath} says.
 *
 * @since 0.0.1
 */
export function cliCommands(options: CliReferenceOptions): CaptureTarget {
  const file = path.posix.join(options.packageDir, "docs", "commands.json");

  return {
    existing: ({ repoRoot }) => (existsSync(path.join(repoRoot, file)) ? [file] : []),
    name: "cli-commands",
    produce: async ({ repoRoot }) => {
      const commands = describeCommands().map((command) => {
        const source = path.posix.join(options.packageDir, commandSourcePath(command.name));

        if (!existsSync(path.join(repoRoot, source))) {
          throw new Error(`cli-commands: ${command.name} has no spec at ${source}`);
        }

        return { ...command, source };
      });
      const source = path.posix.join(options.packageDir, REGISTRY_SOURCE);

      if (!existsSync(path.join(repoRoot, source))) {
        throw new Error(`cli-commands: no command registry at ${source}`);
      }

      const reference: CommandReference = { source, commands };

      return [{ content: json(reference), path: file }];
    },
  };
}

const RUNNER = fileURLToPath(new URL(`cli-capture-runner${path.extname(import.meta.url)}`, import.meta.url));
// The runner resolves `tsx` and `@codefast/cli` from this package.
const RUNNER_PACKAGE = fileURLToPath(new URL("..", import.meta.url));

async function runCaptures(runs: CaptureRuns): Promise<ReadonlyArray<CommandCapture>> {
  const scratch = mkdtempSync(path.join(tmpdir(), "docs-capture-cli-"));
  const input = path.join(scratch, "input.json");
  const result = path.join(scratch, "result.json");

  try {
    writeFileSync(input, JSON.stringify(runs));

    const code = await new Promise<number | null>((resolve, reject) => {
      // One process per produce: the runner swaps the process's streams per run, so two runs never share it.
      const child = spawn(process.execPath, ["--conditions=source", "--import", "tsx/esm", RUNNER, input, result], {
        cwd: RUNNER_PACKAGE,
        env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" },
        stdio: ["ignore", "inherit", "inherit"],
      });

      child.on("error", reject);
      child.on("close", resolve);
    });

    if (code !== 0) {
      throw new Error(`cli-captures: the runner exited with ${String(code)}`);
    }

    return JSON.parse(readFileSync(result, "utf8")) as ReadonlyArray<CommandCapture>;
  } finally {
    rmSync(scratch, { force: true, recursive: true });
  }
}

/**
 * A capture target that runs each command line in `docs/captures/runs.json` over its in-memory sample project, with a
 * clock that never moves, and writes each run beside the list.
 *
 * @remarks
 * The project lives only in memory, so the reports name its fixed root and every write is thrown away; with the clock
 * fixed, two runs print the same bytes.
 *
 * @since 0.0.1
 */
export function cliCaptures(options: CliReferenceOptions): CaptureTarget {
  const capturesDir = path.posix.join(options.packageDir, "docs", "captures");

  return {
    existing: ({ repoRoot }) => {
      const directory = path.join(repoRoot, capturesDir);

      return existsSync(directory)
        ? readdirSync(directory)
            .filter((name) => name.endsWith(".json") && name !== CAPTURE_RUNS_FILE)
            .map((name) => path.posix.join(capturesDir, name))
        : [];
    },
    name: "cli-captures",
    produce: async ({ repoRoot }) => {
      const runs = JSON.parse(readFileSync(path.join(repoRoot, capturesDir, CAPTURE_RUNS_FILE), "utf8")) as CaptureRuns;
      const captures = await runCaptures(runs);

      return captures.map((capture): CapturedFile => ({
        content: json(capture),
        path: path.posix.join(capturesDir, captureFileName(capture.args)),
      }));
    },
  };
}
