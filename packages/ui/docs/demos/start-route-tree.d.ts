import type { AnyRoute } from "@tanstack/react-router";

/** What TanStack Router generates into an app's route tree for the home route the first-screen tutorial shows. */
declare module "@tanstack/react-router" {
  interface FileRoutesByPath {
    "/": {
      id: "/";
      path: "/";
      fullPath: "/";
      preLoaderRoute: unknown;
      parentRoute: AnyRoute;
    };
  }
}
