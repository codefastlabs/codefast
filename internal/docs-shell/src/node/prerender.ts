import type { DocPage } from "@internal/docs-content/collect";

import { DEMO_FRAME_PATH } from "#demo-frame";

/**
 * Options for {@link docsPrerender}.
 *
 * @since 0.0.1
 */
export interface DocsPrerenderOptions {
  /** Whether the site serves a component gallery, whose framed demos run in a page of their own. */
  readonly gallery?: boolean | undefined;
  /** The paths of the pages built from data, the same list that the authored pages may link to. */
  readonly generatedPages: ReadonlyArray<string>;
  /** The site's authored pages. */
  readonly pages: ReadonlyArray<Pick<DocPage, "url">>;
}

/** The `pages` and `prerender` keys of `tanstackStart()`'s options. */
interface DocsPrerenderStartOptions {
  pages: Array<{ path: string }>;
  prerender: {
    autoStaticPathsDiscovery: boolean;
    crawlLinks: boolean;
    enabled: boolean;
    failOnError: boolean;
    onSuccess: (result: { page: { path: string } }) => void;
  };
}

/**
 * A site's prerender plan: what Start is told to render, and which of those pages it has written so far.
 *
 * @since 0.0.1
 */
export interface DocsPrerender {
  /** Every URL path a visitor can open, for the sitemap: the authored pages, then the generated ones. */
  readonly paths: ReadonlyArray<string>;
  /** Spread into `tanstackStart()`'s options. */
  readonly startOptions: DocsPrerenderStartOptions;
  /** The paths Start has not written yet; after its build, the ones it failed to. */
  unrendered(): Array<string>;
}

/**
 * The prerender plan every docs site uses: every authored page, listed rather than crawled, each one confirmed.
 *
 * @remarks
 * - The list holds the authored pages and the generated ones, so it is complete; crawling and Start's own path
 *   discovery are off, since crawling would follow links into other sites' paths.
 * - A page Start renders reports back through `onSuccess`. Start's queue does not propagate a failed page: the error
 *   reaches the build only as an unhandled rejection, which some Nitro presets trap, and a non-zero `retryCount` drops
 *   the page without any error. {@link DocsPrerender.unrendered} lets the build fail on the list itself instead.
 * - Start's sitemap stays off (no `sitemap` key); the site build writes it from {@link DocsPrerender.paths}.
 *
 * @since 0.0.1
 */
export function docsPrerender(options: DocsPrerenderOptions): DocsPrerender {
  const paths = [...options.pages.map((page) => page.url), ...options.generatedPages];
  // The page framed demos run in is written like any other, but it is part of a page and not one of the site's own.
  const written = options.gallery === true ? [...paths, DEMO_FRAME_PATH] : paths;
  const rendered = new Set<string>();

  return {
    paths,
    startOptions: {
      pages: written.map((path) => ({ path })),
      prerender: {
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        enabled: true,
        failOnError: true,
        onSuccess: ({ page }) => {
          rendered.add(page.path);
        },
      },
    },
    unrendered: () => written.filter((path) => !rendered.has(path)),
  };
}
