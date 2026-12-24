import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";

import type { CaptureTarget } from "#capture";

/**
 * One compiler option a preset file sets, with its value as the JSON holds it.
 *
 * @since 0.0.1
 */
export interface PresetOption {
  readonly name: string;
  readonly value: unknown;
}

/**
 * One compiler option a project gets from a preset, with the file that decides it.
 *
 * @since 0.0.1
 */
export interface ResolvedPresetOption extends PresetOption {
  /** The preset file the value comes from, such as `base.json`. */
  readonly setIn: string;
}

/**
 * One preset of a typescript-config package, read from its JSON.
 *
 * @since 0.0.1
 */
export interface Preset {
  /** The file's name without its extension, such as `library`. */
  readonly name: string;
  /** The file's name, as `exports` lists it. */
  readonly file: string;
  /** The file, from the repository root. */
  readonly source: string;
  /** What the file says it is, in its `display`. */
  readonly description: string;
  /** The preset file it extends. */
  readonly extends?: string;
  /** For a build overlay, the preset file it goes over. */
  readonly overlays?: string;
  /** The options the file sets itself, in its own order. */
  readonly own: ReadonlyArray<PresetOption>;
  /** Every option a project gets, by name; an overlay's are those of the preset it goes over with its own on top. */
  readonly resolved: ReadonlyArray<ResolvedPresetOption>;
}

/**
 * The preset reference a typescript-config site renders, as `docs-capture` writes it beside the site's pages.
 *
 * @since 0.0.1
 */
export interface PresetReference {
  /** The manifest that exports the presets, from the repository root. */
  readonly source: string;
  /** Every preset in the order `exports` lists them, the overlays last. */
  readonly presets: ReadonlyArray<Preset>;
}

interface PresetJson {
  readonly compilerOptions?: Readonly<Record<string, unknown>>;
  readonly display?: string;
  readonly extends?: string;
}

/**
 * Options for {@link tsconfigPresets} and {@link tsconfigDiagnostics}.
 *
 * @since 0.0.1
 */
export interface TsconfigPresetsOptions {
  /** The typescript-config package, from the repository root, such as `packages/typescript-config`. */
  readonly packageDir: string;
}

// By the package's naming: `library-build.json` is the build overlay of `library.json`.
const OVERLAY_SUFFIX = "-build";

function json(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function readJson<Value>(file: string): Value {
  return JSON.parse(readFileSync(file, "utf8")) as Value;
}

function resolveOptions(
  file: string,
  files: ReadonlyMap<string, PresetJson>,
): ReadonlyMap<string, ResolvedPresetOption> {
  const preset = files.get(file);

  if (preset === undefined) {
    throw new Error(`tsconfig-presets: ${file} is extended but not exported`);
  }

  const resolved = new Map(preset.extends === undefined ? [] : resolveOptions(path.basename(preset.extends), files));

  for (const [name, value] of Object.entries(preset.compilerOptions ?? {})) {
    resolved.set(name, { name, setIn: file, value });
  }

  return resolved;
}

/**
 * Reads every preset a typescript-config package exports.
 *
 * @throws When a preset has no `display`, or extends a file the package does not export.
 *
 * @since 0.0.1
 */
export function readPresets(repoRoot: string, packageDir: string): PresetReference {
  const { exports } = readJson<{ readonly exports: Readonly<Record<string, string>> }>(
    path.join(repoRoot, packageDir, "package.json"),
  );
  const files = new Map(
    Object.keys(exports).map((key) => {
      const file = path.basename(key);

      return [file, readJson<PresetJson>(path.join(repoRoot, packageDir, file))] as const;
    }),
  );
  const presets = [...files].map(([file, preset]): Preset => {
    const name = path.basename(file, ".json");
    const overlaid = name.endsWith(OVERLAY_SUFFIX) ? `${name.slice(0, -OVERLAY_SUFFIX.length)}.json` : undefined;

    if (preset.display === undefined) {
      throw new Error(`tsconfig-presets: ${file} has no "display"`);
    }

    const resolved = new Map([
      ...(overlaid === undefined ? [] : resolveOptions(overlaid, files)),
      ...resolveOptions(file, files),
    ]);

    return {
      name,
      file,
      source: path.posix.join(packageDir, file),
      description: preset.display,
      ...(preset.extends === undefined ? {} : { extends: path.basename(preset.extends) }),
      ...(overlaid === undefined ? {} : { overlays: overlaid }),
      own: Object.entries(preset.compilerOptions ?? {}).map(([option, value]) => ({ name: option, value })),
      resolved: [...resolved.values()].toSorted((a, b) => (a.name < b.name ? -1 : 1)),
    };
  });

  return {
    source: path.posix.join(packageDir, "package.json"),
    presets: [
      ...presets.filter((preset) => preset.overlays === undefined),
      ...presets.filter((preset) => preset.overlays !== undefined),
    ],
  };
}

/**
 * A capture target that writes `docs/presets.json` from the preset JSON itself.
 *
 * @since 0.0.1
 */
export function tsconfigPresets(options: TsconfigPresetsOptions): CaptureTarget {
  const file = path.posix.join(options.packageDir, "docs", "presets.json");

  return {
    existing: ({ repoRoot }) => (existsSync(path.join(repoRoot, file)) ? [file] : []),
    name: "tsconfig-presets",
    produce: ({ repoRoot }) =>
      Promise.resolve([{ content: json(readPresets(repoRoot, options.packageDir)), path: file }]),
  };
}

/**
 * One line of the sample the diagnostics are captured from.
 *
 * @since 0.0.1
 */
export interface SampleLine {
  /** The line, as the site shows it. */
  readonly code: string;
  /** What the line needs declared and the site does not show. */
  readonly setup?: string;
}

/**
 * The sample the diagnostics are captured from: each line is compiled on its own, so a diagnostic belongs to it even
 * when `tsc` reports no position.
 *
 * @since 0.0.1
 */
export interface DiagnosticsSample {
  /** The file name the site shows over the lines. */
  readonly file: string;
  readonly lines: ReadonlyArray<SampleLine>;
}

/**
 * One diagnostic `tsc` reported.
 *
 * @since 0.0.1
 */
export interface TscDiagnostic {
  /** The code, such as `TS2584`. */
  readonly code: string;
  readonly message: string;
}

/**
 * What `tsc` reports for the sample under one preset.
 *
 * @since 0.0.1
 */
export interface DiagnosticsRun {
  /** The preset's name, such as `library`. */
  readonly preset: string;
  /** Whether the project adds `types: ["node"]`. */
  readonly node: boolean;
  /** For each line of the sample, what `tsc` reports for it; an empty list type-checks. */
  readonly lines: ReadonlyArray<ReadonlyArray<TscDiagnostic>>;
}

/**
 * The captured diagnostics, as committed: the sample's lines and a run for each preset, with and without Node's types.
 *
 * @since 0.0.1
 */
export interface CapturedDiagnostics {
  readonly file: string;
  /** The major version of the `tsc` that ran. */
  readonly typescript: string;
  readonly code: ReadonlyArray<string>;
  readonly runs: ReadonlyArray<DiagnosticsRun>;
}

/**
 * The file in a typescript-config capture folder that lists the sample.
 *
 * @since 0.0.1
 */
export const DIAGNOSTICS_SAMPLE_FILE = "sample.json";

/**
 * Reads the diagnostics out of what `tsc --pretty false` printed.
 *
 * @since 0.0.1
 */
export function parseDiagnostics(output: string): ReadonlyArray<TscDiagnostic> {
  return output.split("\n").flatMap((line) => {
    const match = /^(?:[^()]+\(\d+,\d+\): )?error (TS\d+): (.+)$/.exec(line.trimEnd());

    return match?.[1] !== undefined && match[2] !== undefined ? [{ code: match[1], message: match[2] }] : [];
  });
}

const require = createRequire(import.meta.url);
const TYPESCRIPT_PACKAGE = require.resolve("typescript/package.json");
// The type packages a sample line may use, as a project that installed them would have them.
const TYPE_PACKAGES: Readonly<Record<string, string>> = {
  node: require.resolve("@types/node/package.json"),
  react: require.resolve("@types/react/package.json"),
};

async function runTsc(cwd: string): Promise<ReadonlyArray<TscDiagnostic>> {
  const { bin } = readJson<{ readonly bin: { readonly tsc: string } }>(TYPESCRIPT_PACKAGE);
  const tsc = path.join(path.dirname(TYPESCRIPT_PACKAGE), bin.tsc);

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [tsc, "--project", "tsconfig.json", "--pretty", "false"], { cwd });
    let output = "";

    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const diagnostics = parseDiagnostics(output);

      if (code !== 0 && diagnostics.length === 0) {
        reject(new Error(`tsconfig-diagnostics: tsc exited with ${String(code)}\n${output}`));
      } else {
        resolve(diagnostics);
      }
    });
  });
}

async function mapInPool<Item, Result>(
  items: ReadonlyArray<Item>,
  size: number,
  run: (item: Item, index: number) => Promise<Result>,
): Promise<ReadonlyArray<Result>> {
  const results: Array<Result> = [];
  const queue = items.entries();

  await Promise.all(
    Array.from({ length: size }, async () => {
      for (const [index, item] of queue) {
        results[index] = await run(item, index);
      }
    }),
  );

  return results;
}

/**
 * A capture target that type-checks each line of `docs/captures/sample.json` against each preset, with and without
 * Node's types, and writes what `tsc` reports to `docs/captures/diagnostics.json`.
 *
 * @remarks
 * The sample may use React and Node, whose types come from this package's own dependencies. The build overlays are left
 * out: they are no preset to develop with.
 *
 * @since 0.0.1
 */
export function tsconfigDiagnostics(options: TsconfigPresetsOptions): CaptureTarget {
  const capturesDir = path.posix.join(options.packageDir, "docs", "captures");
  const file = path.posix.join(capturesDir, "diagnostics.json");

  return {
    existing: ({ repoRoot }) => (existsSync(path.join(repoRoot, file)) ? [file] : []),
    name: "tsconfig-diagnostics",
    produce: async ({ repoRoot }) => {
      const sample = readJson<DiagnosticsSample>(path.join(repoRoot, capturesDir, DIAGNOSTICS_SAMPLE_FILE));
      const { version } = readJson<{ readonly version: string }>(TYPESCRIPT_PACKAGE);
      const runs = readPresets(repoRoot, options.packageDir)
        .presets.filter((preset) => preset.overlays === undefined)
        .flatMap((preset) => [false, true].map((node) => ({ node, preset })));
      const programs = runs.flatMap((run) => sample.lines.map((line) => ({ ...run, line })));
      const scratch = mkdtempSync(path.join(tmpdir(), "docs-capture-tsconfig-"));

      try {
        const typesDir = path.join(scratch, "node_modules", "@types");

        mkdirSync(typesDir, { recursive: true });

        for (const [name, manifest] of Object.entries(TYPE_PACKAGES)) {
          symlinkSync(path.dirname(manifest), path.join(typesDir, name), "dir");
        }

        // `runCapture` runs a target twice at once, so each run takes half of the machine.
        const poolSize = Math.max(1, Math.floor(availableParallelism() / 2));
        const diagnostics = await mapInPool(programs, poolSize, ({ line, node, preset }, index) => {
          const project = path.join(scratch, String(index));
          const source = path.join(project, sample.file);

          mkdirSync(path.dirname(source), { recursive: true });
          writeFileSync(source, `${line.setup ?? ""}\n${line.code}\n`);
          writeFileSync(
            path.join(project, "tsconfig.json"),
            json({
              extends: path.join(repoRoot, preset.source),
              ...(node ? { compilerOptions: { types: ["node"] } } : {}),
              include: [sample.file],
            }),
          );

          return runTsc(project);
        });
        const captured: CapturedDiagnostics = {
          file: sample.file,
          typescript: version.split(".")[0] ?? version,
          code: sample.lines.map((line) => line.code),
          runs: runs.map(({ node, preset }, index) => ({
            preset: preset.name,
            node,
            lines: diagnostics.slice(index * sample.lines.length, (index + 1) * sample.lines.length),
          })),
        };

        return [{ content: json(captured), path: file }];
      } finally {
        rmSync(scratch, { force: true, recursive: true });
      }
    },
  };
}
