import { StandalonePage } from "@internal/docs-shell/components/home-page";
import { pageHead } from "@internal/docs-shell/head";
import { loadPageAt } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Brand() {
  const { page } = Route.useLoaderData();

  return <StandalonePage page={page} />;
}

export const Route = createFileRoute("/brand")({
  component: Brand,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.page.description,
          path: "/brand",
          site: siteConfig.id,
          title: loaderData.page.title,
        })
      : {},
  loader: () => loadPageAt("/brand"),
});
