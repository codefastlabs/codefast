import type { Command } from "commander";

import { AUDITS, auditAllSpec, auditSpec } from "#audit/command";
import type { CommandRuntime, CommandSpec } from "#core/command";
import { COMMON_FLAGS, createCommand, flagSpelling } from "#core/command";
import { exportsGenerateCommand } from "#exports/command";
import { publishPrepareCommand } from "#publish/command";
import { sinceStampCommand } from "#since/command";

/**
 * What a command does to the project: `write` commands change files, `audit` commands report findings.
 *
 * @since 0.18.0
 */
export type CommandGroup = "audit" | "write";

/**
 * One flag or value option of a command, as its usage spells it.
 *
 * @since 0.18.0
 */
export interface CommandOptionDescription {
  /** The spelling on the command line, such as `-v, --verbose` or `--base <ref>`. */
  readonly flags: string;
  readonly help: string;
  /** The placeholder of an option that takes a value, such as `ref`; absent for a boolean flag. */
  readonly value?: string | undefined;
}

/**
 * A command as plain data: everything its usage and help say, its group, and the config section it reads.
 *
 * @since 0.18.0
 */
export interface CommandDescription {
  readonly name: string;
  readonly group: CommandGroup;
  readonly description: string;
  /** The optional `[target]` argument every command takes, with its help. */
  readonly target: { readonly help: string };
  /** The command's flags and options, the ones every command shares first. */
  readonly options: ReadonlyArray<CommandOptionDescription>;
  /** The dotted key of its section in `codefast.config.*`, such as `audit.links`; absent when it reads none. */
  readonly configKey?: string | undefined;
}

interface RegisteredCommand {
  readonly description: CommandDescription;
  readonly create: (runtime: CommandRuntime) => Command;
}

function describe<Report, Flag extends string, Option extends string>(
  group: CommandGroup,
  configKey: string | undefined,
  spec: CommandSpec<Report, Flag, Option>,
): RegisteredCommand {
  const flags = Object.entries<string>(spec.flags ?? {}).map(([flag, help]) => ({ flags: flagSpelling(flag), help }));
  const options = Object.entries<{ readonly help: string; readonly value: string }>(spec.options ?? {}).map(
    ([option, { help, value }]) => ({ flags: `${flagSpelling(option)} <${value}>`, help, value }),
  );
  return {
    description: {
      name: spec.name,
      group,
      description: spec.description,
      target: { help: spec.targetHelp },
      options: [...COMMON_FLAGS, ...flags, ...options],
      ...(configKey === undefined ? {} : { configKey }),
    },
    create: (runtime) => createCommand(spec, runtime),
  };
}

// The one list `runCli` builds its program from and `describeCommands` reads: writers first, then the audits.
const COMMANDS: ReadonlyArray<RegisteredCommand> = [
  describe("write", "exports", exportsGenerateCommand),
  describe("write", undefined, publishPrepareCommand),
  describe("write", "since", sinceStampCommand),
  describe("audit", "audit", auditAllSpec),
  ...AUDITS.map((audit) => describe("audit", `audit.${audit.configKey}`, auditSpec(audit))),
];

/**
 * Describes every `codefast` command as plain data, in the order the CLI registers them.
 *
 * @remarks The program `runCli` runs is built from the same list, so the description cannot drift from the CLI.
 *
 * @since 0.18.0
 */
export function describeCommands(): ReadonlyArray<CommandDescription> {
  return COMMANDS.map((command) => command.description);
}

/**
 * Creates the Commander command of every `codefast` command, each running in `runtime`.
 *
 * @since 0.18.0
 */
export function createCommands(runtime: CommandRuntime): Array<Command> {
  return COMMANDS.map((command) => command.create(runtime));
}
