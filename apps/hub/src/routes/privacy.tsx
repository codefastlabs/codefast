import { StandalonePage } from "@internal/docs-shell/components/home-page";
import { loadPage, pageRouteHead } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";
import type { JSX } from "react";

import { siteConfig } from "#site";

function Privacy(): JSX.Element {
  const { page } = Route.useLoaderData();

  return <StandalonePage aside page={page} />;
}

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: pageRouteHead(siteConfig.id),
  loader: loadPage,
});
