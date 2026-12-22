import type { CommandPageData } from "@internal/docs-shell/command-loader";
import { loadCommandPage } from "@internal/docs-shell/command-loader";
import { CommandPage } from "@internal/docs-shell/components/commands/command-page";
import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Command() {
  const { name } = Route.useLoaderData();

  return (
    <DocsLayout>
      <CommandPage name={name} />
    </DocsLayout>
  );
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
