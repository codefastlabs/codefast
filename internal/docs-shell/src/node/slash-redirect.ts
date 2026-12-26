/** A route of Vercel's Build Output API that redirects the paths `src` matches. */
interface VercelRedirect {
  readonly headers: { readonly Location: string };
  readonly src: string;
  readonly status: 308;
}

/**
 * The Vercel route that gives a page one address: a path that ends in a slash answers with a permanent redirect to the
 * path without it.
 *
 * @remarks
 * - Start's own server redirects such a path, but Vercel serves a prerendered page at both before it asks that server. In
 *   the browser the router then reads a path the page was not drawn for.
 * - Each part of the path holds only the characters an address of these sites has, so no crafted one leads elsewhere.
 *
 * @since 0.0.2
 */
export const SLASH_REDIRECT: VercelRedirect = {
  headers: { Location: "/$1" },
  src: String.raw`^/((?:[\w.-]+/)*[\w.-]+)/$`,
  status: 308,
};
