import { createRouter } from "@tanstack/react-router";

import { routeTree } from "#routeTree.gen";
import { siteConsent } from "#site";

/**
 * Creates the router; on the client it also starts resolving the visitor's region, overlapping that round trip with
 * hydration.
 */
export function getRouter() {
  if (typeof window !== "undefined") {
    siteConsent.ensureInitialConsentResolved();
  }

  return createRouter({ defaultPreload: "intent", routeTree, scrollRestoration: true });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
