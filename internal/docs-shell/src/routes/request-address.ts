import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

/**
 * The full address the page was asked for, on the server and in the browser alike.
 *
 * @since 0.0.4
 */
export const requestAddress: () => string = createIsomorphicFn()
  .server(() => getRequest().url)
  .client(() => window.location.href);
