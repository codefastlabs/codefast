import { loadApiIndex } from "@internal/docs-shell/api-loader";
import { ApiIndexPage } from "@internal/docs-shell/components/api/api-index-page";
import { DocsLayout } from "@internal/docs-shell/components/docs-layout";
import { pageHead } from "@internal/docs-shell/head";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function ApiIndex() {
  return (
    <DocsLayout>
      <ApiIndexPage />
    </DocsLayout>
  );
}

export const Route = createFileRoute("/api/")({
  component: ApiIndex,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({ description: loaderData.description, path: "/api", site: siteConfig.id, title: "API" })
      : {},
  loader: () => loadApiIndex(),
});
