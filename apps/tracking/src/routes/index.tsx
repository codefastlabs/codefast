import { HomePage } from "@internal/docs-shell/pages/home-page";
import { loadPage, pageRouteHead } from "@internal/docs-shell/routes/page-route";
import { createFileRoute } from "@tanstack/react-router";

import { siteConfig } from "#site";

function Home() {
  const { page } = Route.useLoaderData();

  return <HomePage page={page} />;
}

export const Route = createFileRoute("/")({
  component: Home,
  head: pageRouteHead(siteConfig.id),
  loader: loadPage,
});
