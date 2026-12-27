import type { JSX } from "react";
import { commandReference } from "virtual:docs-shell/commands";

import { COMMAND_GROUPS, commandList } from "#data/command-loader";
import { DocsFrame } from "#frame/docs-frame";
import { CAPTION_CODE_CLASS } from "#parts/code/code-styles";
import { EnglishContent } from "#parts/english-content";
import { FilteredIndex } from "#parts/filtered-index";
import { githubEditUrl } from "#site/github";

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
    <EnglishContent>
      <DocsFrame
        editUrl={githubEditUrl(commandReference.source)}
        lead="Every command the CLI runs. Each page shows its usage, arguments, options and exit codes, and a captured run."
        section={[]}
        title="Commands"
        toc={groups.map((group) => ({ depth: 2 as const, id: group.id, title: group.title }))}
      >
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
    </EnglishContent>
  );
}
