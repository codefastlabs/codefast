import { DocsPage } from "@internal/docs-shell/pages/docs-page";
import { loadPage, pageRouteHead } from "@internal/docs-shell/routes/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Page() {
  const { page } = Route.useLoaderData();

  return <DocsPage page={page} />;
}

export const Route = createFileRoute("/$")({
  component: Page,
  head: pageRouteHead(siteConfig.id),
  loader: loadPage,
});
