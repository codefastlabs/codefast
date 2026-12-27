import { docsRouterOptions } from "@internal/docs-shell/routes/router-options";
import { createRouter } from "@tanstack/react-router";

import { routeTree } from "#routeTree.gen";
import { siteConsent } from "#site";

/**
 * Creates the router in the language of the address; on the client it also starts resolving the visitor's region,
 * overlapping that round trip with hydration.
 */
export async function getRouter() {
  if (typeof window !== "undefined") {
    siteConsent.ensureInitialConsentResolved();
  }

  return createRouter({ ...(await docsRouterOptions()), routeTree });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: Awaited<ReturnType<typeof getRouter>>;
  }
}
