import { loadApiIndex } from "@internal/docs-shell/api-loader";
import { ApiIndexPage } from "@internal/docs-shell/components/api/api-index-page";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

export const Route = createFileRoute("/api/")({
  component: ApiIndexPage,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/api", site: siteConfig.id, title: "API" })
      : {},
  loader: () => loadApiIndex(),
});
