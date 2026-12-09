import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { DocsPage } from "@internal/docs-shell/components/docs-page";
import { pageHead } from "@internal/docs-shell/head";
import type { DocsPageData } from "@internal/docs-shell/page-loader";
import { loadPageAt } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Page() {
  const { page } = Route.useLoaderData();

  return (
    <DocsLayout>
      <DocsPage page={page} />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/$")({
  component: Page,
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
    loadPageAt(location.pathname),
});
