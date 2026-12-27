import { ComponentPage } from "@internal/docs-shell/pages/component-page";
import { loadComponentPage, pageRouteHead } from "@internal/docs-shell/routes/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Component() {
  const { page } = Route.useLoaderData();

  return <ComponentPage page={page} />;
}

export const Route = createFileRoute("/components/$category/$slug")({
  component: Component,
  head: pageRouteHead(siteConfig.id),
  loader: loadComponentPage,
});
