import { createMemoryHistory, createRootRoute, createRouter, RouterContextProvider } from "@tanstack/react-router";
import type { JSX, ReactNode } from "react";

/**
 * `children` under the real router with `pathname` open, for what the router itself puts on a link.
 */
export function atPath(pathname: string, children: ReactNode): JSX.Element {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [pathname] }),
    routeTree: createRootRoute(),
  });

  return <RouterContextProvider router={router}>{children}</RouterContextProvider>;
}
