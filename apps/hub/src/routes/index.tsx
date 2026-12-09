import { HomePage } from "@internal/docs-shell/components/home-page";
import { PackageGrid } from "@internal/docs-shell/components/package-grid";
import { pageHead } from "@internal/docs-shell/head";
import { loadPageAt } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Home() {
  const { page } = Route.useLoaderData();

  return (
    <HomePage page={page}>
      <PackageGrid />
    </HomePage>
  );
}

export const Route = createFileRoute("/")({
  component: Home,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.page.description,
          path: "/",
          site: siteConfig.id,
          title: loaderData.page.title,
        })
      : {},
  loader: () => loadPageAt("/"),
});
