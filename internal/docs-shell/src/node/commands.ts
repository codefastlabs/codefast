import { readCommandCaptures, readCommandReference } from "@internal/docs-capture/reference-files";
import type { Plugin } from "vite";

import { COMMANDS_PATH, commandUrl } from "#data/command-paths";

/** The id of the module that serves a cli site's command reference and captured runs. */
const COMMANDS_MODULE_ID = "virtual:docs-shell/commands";

const RESOLVED_ID = `\0${COMMANDS_MODULE_ID}`;

/**
 * The URL paths of a site's commands index and command pages, in reference order; empty without a reference.
 *
 * @since 0.0.1
 */
export function commandPaths(docsDir: string): Array<string> {
  const commands = readCommandReference(docsDir)?.data.commands ?? [];

  return commands.length === 0 ? [] : [COMMANDS_PATH, ...commands.map((command) => commandUrl(command.name))];
}

/**
 * Serves `virtual:docs-shell/commands`: the command reference and every captured run, or `null` and none on a site
 * whose package has no reference.
 *
 * @since 0.0.1
 */
export function docsCommands(options: { readonly docsDir: string }): Plugin {
  return {
    load(id) {
      if (id !== RESOLVED_ID) {
        return undefined;
      }

      const reference = readCommandReference(options.docsDir);

      if (reference === undefined) {
        return "export const commandReference = null; export const captures = {};";
      }

      const captures = readCommandCaptures(options.docsDir);

      for (const file of [...reference.files, ...captures.files]) {
        this.addWatchFile(file);
      }

      return [
        `export const commandReference = ${JSON.stringify(reference.data)};`,
        `export const captures = ${JSON.stringify(captures.data)};`,
      ].join("\n");
    },
    name: "docs-shell-commands",
    resolveId(id) {
      return id === COMMANDS_MODULE_ID ? RESOLVED_ID : undefined;
    },
  };
}
