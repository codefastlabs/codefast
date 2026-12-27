import { loadCommandsIndex } from "@internal/docs-shell/data/command-loader";
import { CommandsIndexPage } from "@internal/docs-shell/pages/commands-index-page";
import { pageHead } from "@internal/docs-shell/routes/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

export const Route = createFileRoute("/commands/")({
  component: CommandsIndexPage,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/commands", site: siteConfig.id, title: "Commands" })
      : {},
  loader: () => loadCommandsIndex(),
});
