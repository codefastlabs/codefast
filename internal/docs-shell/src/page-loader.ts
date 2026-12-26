import type { DemoModule, ManifestPage, PageModule } from "@internal/docs-content/manifest";
import { demos, manifest, pages } from "virtual:docs-content/pages";

import { moduleCache } from "#module-cache";

/**
 * What a page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface DocsPageData {
  readonly page: ManifestPage;
}

/**
 * Finds a page by its URL path.
 *
 * @since 0.0.1
 */
export function findPage(url: string): ManifestPage | undefined {
  const normalized = url === "/" ? "/" : url.replace(/\/$/, "");

  return manifest.pages.find((page) => page.url === normalized);
}

/**
 * Starts loading a page's chunk, once.
 *
 * @since 0.0.1
 */
export const pageModule: (slug: string) => Promise<PageModule> = moduleCache(pages, "docs page");

/**
 * Starts loading a demo's chunk, once.
 *
 * @since 0.0.1
 */
export const demoModule: (name: string) => Promise<DemoModule> = moduleCache(demos, "demo");

/**
 * Loads a page and every demo it names, for a route loader.
 *
 * @remarks
 * Awaiting the demos too is what keeps the prerendered HTML free of pending Suspense boundaries: by render time every
 * module the page needs has resolved, so `use()` reads it synchronously.
 *
 * @since 0.0.1
 */
export async function loadDocsPage(page: ManifestPage): Promise<DocsPageData> {
  await Promise.all([pageModule(page.slug), ...page.demos.map((name) => demoModule(name))]);

  return { page };
}
