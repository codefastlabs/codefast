import { StandalonePage } from "@internal/docs-shell/components/home-page";
import { loadPage, pageRouteHead } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Brand() {
  const { page } = Route.useLoaderData();

  return <StandalonePage page={page} />;
}

export const Route = createFileRoute("/brand")({
  component: Brand,
  head: pageRouteHead(siteConfig.id),
  loader: loadPage,
});
