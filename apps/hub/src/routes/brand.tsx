import { StandalonePage } from "@internal/docs-shell/pages/home-page";
import { loadPage, pageRouteHead } from "@internal/docs-shell/routes/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Brand() {
  const { page } = Route.useLoaderData();

  return <StandalonePage accent page={page} />;
}

export const Route = createFileRoute("/brand")({
  component: Brand,
  head: pageRouteHead(siteConfig.id),
  loader: loadPage,
});
