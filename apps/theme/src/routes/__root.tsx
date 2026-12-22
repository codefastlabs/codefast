import { NotFoundPage } from "@internal/docs-shell/components/not-found-page";
import { SiteDocument } from "@internal/docs-shell/components/site-document";
import { rootHead } from "@internal/docs-shell/root-head";
import { createRootRoute, isNotFound, Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { siteConfig, siteConsent } from "#site";

import stylesheet from "#styles.css?url";

function RootDocument({ children }: { readonly children: ReactNode }) {
  return (
    <SiteDocument config={siteConfig} consent={siteConsent}>
      {children}
    </SiteDocument>
  );
}

export const Route = createRootRoute({
  component: Outlet,
  // A path that matches no page renders the root's 404, so only the root's head() runs for it.
  head: ({ match }) => rootHead({ notFound: isNotFound(match.error), site: siteConfig.id, stylesheet }),
  notFoundComponent: NotFoundPage,
  shellComponent: RootDocument,
});
