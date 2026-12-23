import type { AnyRoute } from "@tanstack/react-router";

/** What TanStack Router generates into an app's route tree for the server route the request-scope guide shows. */
declare module "@tanstack/react-router" {
  interface FileRoutesByPath {
    "/api/orders/$id": {
      id: "/api/orders/$id";
      path: "/api/orders/$id";
      fullPath: "/api/orders/$id";
      preLoaderRoute: unknown;
      parentRoute: AnyRoute;
    };
  }
}
