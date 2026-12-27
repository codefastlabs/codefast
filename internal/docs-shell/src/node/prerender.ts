import { languagePath } from "@internal/docs-content/paths";
import type { DocsContentPlugin } from "@internal/docs-content/vite-plugin";

import { COMPONENTS_PATH } from "#data/component-catalog";
import { DEMO_FRAME_PATH } from "#data/demo-frame";

/**
 * Options for {@link docsPrerender}.
 *
 * @since 0.0.1
 */
export interface DocsPrerenderOptions {
  /** The site's authored pages in each of its languages, as `docsContent` hands them out. */
  readonly content: Pick<DocsContentPlugin["api"], "languages" | "pages">;
  /** The paths of the pages built from data, the same list that the authored pages may link to. */
  readonly generatedPages: ReadonlyArray<string>;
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
  /**
   * The URL path of every page, for the sitemap: the authored pages, then the generated ones, then each translation. A
   * page's address in a language it has no translation in is not one of them, since it names the English page as its own.
   */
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
 * - The list holds the authored pages and the generated ones, each at its address in every language, so it is complete;
 *   crawling and Start's own path discovery are off, since crawling would follow links into other sites' paths.
 * - A page Start renders reports back through `onSuccess`. Start's queue does not propagate a failed page: the error
 *   reaches the build only as an unhandled rejection, which some Nitro presets trap, and a non-zero `retryCount` drops
 *   the page without any error. {@link DocsPrerender.unrendered} lets the build fail on the list itself instead.
 * - Start's sitemap stays off (no `sitemap` key); the site build writes it from {@link DocsPrerender.paths}.
 *
 * @since 0.0.1
 */
export function docsPrerender({ content, generatedPages }: DocsPrerenderOptions): DocsPrerender {
  const english = [...content.pages().map((page) => page.url), ...generatedPages];
  const translated = content.languages.flatMap((language) =>
    content
      .pages(language)
      .filter((page) => page.language === language)
      .map((page) => languagePath(language, page.url)),
  );
  const written = [
    ...english,
    ...content.languages.flatMap((language) => english.map((url) => languagePath(language, url))),
    // A gallery's framed demos run in a page of their own, which is written like any other but is not one of the site's.
    ...(english.includes(COMPONENTS_PATH) ? [DEMO_FRAME_PATH] : []),
  ];
  const rendered = new Set<string>();

  return {
    paths: [...english, ...translated],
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
