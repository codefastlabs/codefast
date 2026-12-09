import { collectDocs } from "@internal/docs-content/collect";

import { apiPaths } from "#node/site-sources";

/**
 * Options for {@link docsPrerender}.
 */
export interface DocsPrerenderOptions {
  /** The site's authored docs folder. */
  readonly docsDir: string;
}

/**
 * What {@link docsPrerender} returns: the `pages`, `prerender` and `sitemap` keys of `tanstackStart()`'s options.
 */
export interface DocsPrerenderConfig {
  pages: Array<{ path: string }>;
  prerender: {
    autoStaticPathsDiscovery: boolean;
    crawlLinks: boolean;
    enabled: boolean;
    failOnError: boolean;
    filter: (page: { path: string }) => boolean;
    retryCount: number;
  };
  sitemap: { enabled: boolean; outputPath: string };
}

/**
 * The prerender settings every docs site uses: every authored page, listed rather than crawled.
 *
 * @remarks
 * - Pages come from the docs folder and the API outline, so a page that fails to render fails the build instead of going missing.
 * - `crawlLinks` is off: the list is complete, and crawling would follow links into other sites' paths.
 * - The filter drops any path with `?` or `#`, which Start writes to odd file names.
 * - `retryCount: 0` and `failOnError` make a broken page fail fast; the post-build check then confirms every page landed.
 * - Start's sitemap is off; the post-build step writes it from the same page list with production URLs.
 */
export function docsPrerender(options: DocsPrerenderOptions): DocsPrerenderConfig {
  const { pages } = collectDocs({ docsDir: options.docsDir });

  return {
    pages: [...pages.map((page) => page.url), ...apiPaths(options.docsDir)].map((url) => ({ path: url })),
    prerender: {
      autoStaticPathsDiscovery: false,
      crawlLinks: false,
      enabled: true,
      failOnError: true,
      filter: (page) => !/[?#]/.test(page.path),
      retryCount: 0,
    },
    sitemap: { enabled: false, outputPath: "sitemap.xml" },
  };
}
