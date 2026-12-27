import type {
  DemoModule,
  DocsManifest,
  ManifestPage,
  PageModule,
  TranslationModule,
} from "@internal/docs-content/manifest";
import { demos, manifest, pages } from "virtual:docs-content/pages";

import { moduleCache } from "#lib/module-cache";

/**
 * A site's pages in one language: what lists them, and the chunk of each.
 */
export interface LanguageDocs {
  readonly manifest: DocsManifest;
  /** Starts loading a page's chunk, once. */
  readonly pageModule: (slug: string) => Promise<PageModule>;
}

/**
 * The site's pages in English, which every page of the site loads with.
 */
export const ENGLISH_DOCS: LanguageDocs = { manifest, pageModule: moduleCache(pages, "docs page") };

/**
 * The site's pages in a language beyond English, from the module that lists them; a page with no translation yet is the
 * English one.
 */
export function translatedDocs({ manifest, pages }: TranslationModule): LanguageDocs {
  const translation = moduleCache(pages, "docs page");

  return {
    manifest,
    pageModule: (slug) => (Object.hasOwn(pages, slug) ? translation(slug) : ENGLISH_DOCS.pageModule(slug)),
  };
}

/**
 * What a page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface DocsPageData {
  readonly page: ManifestPage;
}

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
export async function loadDocsPage(page: ManifestPage, docs: LanguageDocs): Promise<DocsPageData> {
  await Promise.all([docs.pageModule(page.slug), ...page.demos.map((name) => demoModule(name))]);

  return { page };
}
