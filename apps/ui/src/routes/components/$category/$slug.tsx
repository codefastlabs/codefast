import { ComponentPage } from "@internal/docs-shell/components/component-page";
import { pageHead } from "@internal/docs-shell/head";
import type { DocsPageData } from "@internal/docs-shell/page-loader";
import { loadComponentPageAt } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Component() {
  const { page } = Route.useLoaderData();

  return <ComponentPage page={page} />;
}

export const Route = createFileRoute("/components/$category/$slug")({
  component: Component,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.page.description,
          path: loaderData.page.url,
          site: siteConfig.id,
          title: loaderData.page.title,
        })
      : {},
  // The context is typed by hand: inferred, a loader that reads it loops back through `Route` and loses its data type.
  loader: ({ location }: { readonly location: { readonly pathname: string } }): Promise<DocsPageData> =>
    loadComponentPageAt(location.pathname),
});
