import type { CommandPageData } from "@internal/docs-shell/data/command-loader";
import { loadCommandPage } from "@internal/docs-shell/data/command-loader";
import { CommandPage } from "@internal/docs-shell/pages/command-page";
import { pageHead } from "@internal/docs-shell/routes/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Command() {
  const { name } = Route.useLoaderData();

  return <CommandPage name={name} />;
}

export const Route = createFileRoute("/commands/$slug")({
  component: Command,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.description,
          path: `/commands/${loaderData.slug}`,
          site: siteConfig.id,
          title: loaderData.name,
        })
      : {},
  // The context is typed by hand: inferred, a loader that reads it loops back through `Route` and loses its data type.
  loader: ({ params }: { readonly params: { readonly slug: string } }): CommandPageData => loadCommandPage(params.slug),
});
