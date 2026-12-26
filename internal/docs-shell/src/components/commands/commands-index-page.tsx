import type { JSX } from "react";
import { commandReference } from "virtual:docs-shell/commands";

import { COMMAND_GROUPS, commandList } from "#command-loader";
import { CAPTION_CODE_CLASS } from "#components/code/code-styles";
import { DocsFrame } from "#components/docs-frame";
import { FilteredIndex } from "#components/filtered-index";
import { githubEditUrl } from "#github";

/**
 * The commands index: every command by group, each with its one-line description, and a filter; its outline is the
 * groups the filter leaves, and "Edit on GitHub" opens the file the CLI registers its commands in.
 *
 * @since 0.0.1
 */
export function CommandsIndexPage(): JSX.Element | null {
  if (commandReference === null) {
    return null;
  }

  const commands = commandList();
  const groups = COMMAND_GROUPS.map((group) => ({
    id: group.id,
    items: commands
      .filter((command) => command.group === group.id)
      .map((command) => ({
        chips: [],
        summary: command.description,
        summaryText: command.description,
        title: command.name,
        url: command.url,
      })),
    title: group.title,
  })).filter((group) => group.items.length > 0);

  return (
    <DocsFrame
      crumbs={{ section: [], title: "Commands" }}
      editUrl={githubEditUrl(commandReference.source)}
      section="Commands"
      toc={groups.map((group) => ({ depth: 2 as const, id: group.id, title: group.title }))}
    >
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Commands</h1>
        <p className="text-lg text-pretty text-muted-foreground">
          Every command the CLI runs. Each page shows its usage, arguments, options and exit codes, and a captured run.
        </p>
      </header>
      <FilteredIndex
        caption={
          <>
            Generated from <code className={CAPTION_CODE_CLASS}>describeCommands()</code>
          </>
        }
        emptyNoun="command"
        explain="The filter reads names and summaries."
        groups={groups}
        label="Filter commands"
        noun={["command", "commands"]}
        placeholder="Name or word, like links"
      />
    </DocsFrame>
  );
}
