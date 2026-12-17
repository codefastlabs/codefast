import type { ApiPageData } from "@internal/docs-shell/api-loader";
import { loadApiPage } from "@internal/docs-shell/api-loader";
import { ApiPageView } from "@internal/docs-shell/components/api/api-page";
import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function ApiPage() {
  const { slug } = Route.useLoaderData();

  return (
    <DocsLayout>
      <ApiPageView slug={slug} />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/api/$slug")({
  component: ApiPage,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.description,
          path: `/api/${loaderData.slug}`,
          site: siteConfig.id,
          title: loaderData.title,
        })
      : {},
  // The context is typed by hand: inferred, a loader that reads it loops back through `Route` and loses its data type.
  loader: ({ params }: { readonly params: { readonly slug: string } }): Promise<ApiPageData> =>
    loadApiPage(params.slug),
});
