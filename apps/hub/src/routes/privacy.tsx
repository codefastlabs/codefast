import { StandalonePage } from "@internal/docs-shell/components/home-page";
import { pageHead } from "@internal/docs-shell/head";
import { loadPageAt } from "@internal/docs-shell/page-route";
import { createFileRoute } from "@tanstack/react-router";
import type { JSX } from "react";

import { siteConfig } from "#site";

function Privacy(): JSX.Element {
  const { page } = Route.useLoaderData();

  return <StandalonePage aside page={page} />;
}

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.page.description,
          path: "/privacy",
          site: siteConfig.id,
          title: loaderData.page.title,
        })
      : {},
  loader: () => loadPageAt("/privacy"),
});
