import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

import { COMMANDS_PATH, commandUrl } from "#command-paths";

/**
 * The id of the module that serves a cli site's command reference and captured runs.
 *
 * @since 0.0.1
 */
export const COMMANDS_MODULE_ID = "virtual:docs-shell/commands";

const RESOLVED_ID = `\0${COMMANDS_MODULE_ID}`;

/**
 * The file name of a package's command reference, beside its pages in `docs/`; `docs-capture` writes it.
 *
 * @since 0.0.1
 */
export const COMMANDS_FILE = "commands.json";

/**
 * The folder of a package's captured command runs, beside its pages in `docs/`, and the run list in it.
 *
 * @since 0.0.1
 */
export const CAPTURES_DIR = "captures";

const RUNS_FILE = "runs.json";

interface CommandEntry {
  readonly name: string;
}

/**
 * The names of the commands in a site's reference, in its order; empty without one.
 *
 * @since 0.0.1
 */
export function commandNames(docsDir: string): Array<string> {
  const file = path.join(docsDir, COMMANDS_FILE);

  if (!existsSync(file)) {
    return [];
  }

  const { commands } = JSON.parse(readFileSync(file, "utf8")) as { readonly commands: ReadonlyArray<CommandEntry> };

  return commands.map((command) => command.name);
}

/**
 * The URL paths of a site's commands index and command pages, in reference order; empty without a reference.
 *
 * @since 0.0.1
 */
export function commandPaths(docsDir: string): Array<string> {
  const names = commandNames(docsDir);

  return names.length === 0 ? [] : [COMMANDS_PATH, ...names.map((name) => commandUrl(name))];
}

function readCaptures(capturesDir: string): Record<string, unknown> {
  if (!existsSync(capturesDir)) {
    return {};
  }

  return Object.fromEntries(
    readdirSync(capturesDir)
      .filter((name) => name.endsWith(".json") && name !== RUNS_FILE)
      .toSorted()
      .map((name) => [name.slice(0, -".json".length), JSON.parse(readFileSync(path.join(capturesDir, name), "utf8"))]),
  );
}

/**
 * Serves `virtual:docs-shell/commands`: the command reference and every captured run, or `null` and none on a site
 * whose package has no reference.
 *
 * @since 0.0.1
 */
export function docsCommands(options: { readonly docsDir: string }): Plugin {
  const file = path.join(options.docsDir, COMMANDS_FILE);
  const capturesDir = path.join(options.docsDir, CAPTURES_DIR);

  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      if (!existsSync(file)) {
        return "export const commandReference = null; export const captures = {};";
      }

      this.addWatchFile(file);

      const captures = readCaptures(capturesDir);

      for (const name of Object.keys(captures)) {
        this.addWatchFile(path.join(capturesDir, `${name}.json`));
      }

      return [
        `export const commandReference = ${readFileSync(file, "utf8")};`,
        `export const captures = ${JSON.stringify(captures)};`,
      ].join("\n");
    },
    name: "docs-shell-commands",
    resolveId(id) {
      return id === COMMANDS_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
