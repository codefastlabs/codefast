import type { AnyRoute } from "@tanstack/react-router";

/** What TanStack Router generates into an app's route tree for the routes the guides show. */
declare module "@tanstack/react-router" {
  interface FileRoutesByPath {
    "/": {
      id: "/";
      path: "/";
      fullPath: "/";
      preLoaderRoute: unknown;
      parentRoute: AnyRoute;
    };
    "/_app": {
      id: "/_app";
      path: "";
      fullPath: "/";
      preLoaderRoute: unknown;
      parentRoute: AnyRoute;
    };
    "/project": {
      id: "/project";
      path: "/project";
      fullPath: "/project";
      preLoaderRoute: unknown;
      parentRoute: AnyRoute;
    };
  }
}
