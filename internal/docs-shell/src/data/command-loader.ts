import type { CommandCapture, CommandEntry } from "@internal/docs-capture/model";
import { notFound } from "@tanstack/react-router";
import { captures, commandReference } from "virtual:docs-shell/commands";

import { COMMANDS_PATH, commandSlug, commandUrl } from "#data/command-paths";
import { isInSection } from "#site/site-config";

/**
 * The groups a command sits in, in the order the index and the nav show them, with their titles.
 *
 * @since 0.0.1
 */
export const COMMAND_GROUPS: ReadonlyArray<{ readonly id: CommandEntry["group"]; readonly title: string }> = [
  { id: "write", title: "Write" },
  { id: "audit", title: "Audit" },
];

/**
 * The title of a command's group.
 *
 * @since 0.0.1
 */
export function commandGroupTitle(group: CommandEntry["group"]): string {
  return COMMAND_GROUPS.find((candidate) => candidate.id === group)?.title ?? group;
}

/**
 * A command with the URL of its page.
 *
 * @since 0.0.1
 */
export interface ListedCommand extends CommandEntry {
  readonly url: string;
}

/**
 * Every command, group by group in {@link COMMAND_GROUPS} order and in reference order within a group, for the index,
 * the nav and the pager.
 *
 * @since 0.0.1
 */
export function commandList(): ReadonlyArray<ListedCommand> {
  const commands = commandReference?.commands ?? [];

  return COMMAND_GROUPS.flatMap((group) =>
    commands
      .filter((command) => command.group === group.id)
      .map((command) => ({ ...command, url: commandUrl(command.name) })),
  );
}

/**
 * A command's captured runs: its report and its `--json` document, the first of each the capture list holds.
 *
 * @since 0.0.1
 */
export function commandCaptures(name: string): {
  readonly json?: CommandCapture | undefined;
  readonly report?: CommandCapture | undefined;
} {
  const runs = Object.values(captures).filter((capture) => capture.args[0] === name);

  return {
    json: runs.find((capture) => capture.args.includes("--json")),
    report: runs.find((capture) => !capture.args.includes("--json")),
  };
}

/**
 * What a command page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface CommandPageData {
  readonly description: string;
  readonly name: string;
  readonly slug: string;
}

/**
 * A command page route's loader body: the command, or the 404.
 *
 * @since 0.0.1
 */
export function loadCommandPage(slug: string): CommandPageData {
  const command = commandReference?.commands.find((candidate) => commandSlug(candidate.name) === slug);

  if (command === undefined) {
    throw notFound();
  }

  return { description: command.description, name: command.name, slug };
}

/**
 * The commands index route's loader body: the 404 on a site without a command reference.
 *
 * @since 0.0.1
 */
export function loadCommandsIndex(): { readonly description: string } {
  if (commandReference === null) {
    throw notFound();
  }

  return { description: "Every command the CLI runs, with its usage, arguments, options and a captured run." };
}

/**
 * Whether `pathname` is the commands index or a command's page.
 *
 * @since 0.0.1
 */
export function isCommandPath(pathname: string): boolean {
  return commandReference !== null && isInSection(COMMANDS_PATH, pathname);
}
