import { loadCommandsIndex } from "@internal/docs-shell/command-loader";
import { CommandsIndexPage } from "@internal/docs-shell/components/commands/commands-index-page";
import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function CommandsIndex() {
  return (
    <DocsLayout>
      <CommandsIndexPage />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/commands/")({
  component: CommandsIndex,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/commands", site: siteConfig.id, title: "Commands" })
      : {},
  loader: () => loadCommandsIndex(),
});
