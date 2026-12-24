import { collectDocs } from "@internal/docs-content/collect";

import { DEMO_FRAME_PATH } from "#demo-frame";
import { commandPaths } from "#node/commands";
import { presetPaths } from "#node/presets";
import { apiPaths, galleryPaths } from "#node/site-sources";

/**
 * Options for {@link docsPrerender}.
 *
 * @since 0.0.1
 */
export interface DocsPrerenderOptions {
  /** The site's authored docs folder. */
  readonly docsDir: string;
  /** The `{{name}}` values its pages may name, so a page's title reads as it does on the page. */
  readonly facts?: Readonly<Record<string, string>> | undefined;
  /** Whether the site serves a component gallery under `/components`, whose pages are prerendered too. */
  readonly gallery?: boolean | undefined;
}

/**
 * The `pages` and `prerender` keys of `tanstackStart()`'s options.
 *
 * @since 0.0.1
 */
export interface DocsPrerenderStartOptions {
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
  /** Every URL path a visitor can open, for the sitemap: the authored pages, then the API pages. */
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
 * - Pages come from the docs folder, the API outline (its API pages, and the gallery's on a site with one) and the
 *   command and preset references, so the list is complete; crawling and Start's own path
 *   discovery are off, since crawling would follow links into other sites' paths.
 * - A page Start renders reports back through `onSuccess`. Start's queue does not propagate a failed page: the error
 *   reaches the build only as an unhandled rejection, which some Nitro presets trap, and a non-zero `retryCount` drops
 *   the page without any error. {@link DocsPrerender.unrendered} lets the build fail on the list itself instead.
 * - Start's sitemap stays off (no `sitemap` key); the site build writes it from {@link DocsPrerender.paths}.
 *
 * @since 0.0.1
 */
export function docsPrerender(options: DocsPrerenderOptions): DocsPrerender {
  const { pages } = collectDocs({ docsDir: options.docsDir, facts: options.facts });
  const paths = [
    ...pages.map((page) => page.url),
    ...apiPaths(options.docsDir),
    ...commandPaths(options.docsDir),
    ...presetPaths(options.docsDir),
    ...(options.gallery === true ? galleryPaths(options.docsDir) : []),
  ];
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
