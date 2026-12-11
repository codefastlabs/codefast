import type { ManifestPage, PageModule } from "@internal/docs-content/manifest";
import type { ComponentType } from "react";
import { demos, manifest, pages } from "virtual:docs-content/pages";

/**
 * A promise that also carries React's `status`/`value` fields, so `use()` reads it synchronously once it has settled.
 *
 * @remarks
 * React sets the same fields itself on a promise it has seen; setting them on load means a page that a loader already
 * awaited never suspends on first render, during prerender or hydration.
 *
 * @since 0.0.1
 */
export type TrackedPromise<Value> = Promise<Value>;

/**
 * What a page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface DocsPageData {
  readonly page: ManifestPage;
}

const pageModules = new Map<string, TrackedPromise<PageModule>>();
const demoModules = new Map<string, TrackedPromise<{ default: ComponentType }>>();

/**
 * Marks a promise so React's `use()` reads it synchronously once it has settled.
 *
 * @since 0.0.1
 */
export function track<Value>(promise: Promise<Value>): TrackedPromise<Value> {
  const fields: { status: "fulfilled" | "pending"; value?: Value } = Object.assign(promise, {
    status: "pending" as const,
  });

  void promise.then((value) => {
    fields.status = "fulfilled";
    fields.value = value;
  });

  return promise;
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
export function pageModule(slug: string): TrackedPromise<PageModule> {
  let module = pageModules.get(slug);

  if (!module) {
    const load = pages[slug];

    if (!load) {
      throw new Error(`No docs page "${slug}"`);
    }

    module = track(load());
    pageModules.set(slug, module);
  }

  return module;
}

/**
 * Starts loading a demo's chunk, once.
 *
 * @since 0.0.1
 */
export function demoModule(name: string): TrackedPromise<{ default: ComponentType }> {
  let module = demoModules.get(name);

  if (!module) {
    const load = demos[name];

    if (!load) {
      throw new Error(`No demo "${name}"`);
    }

    module = track(load());
    demoModules.set(name, module);
  }

  return module;
}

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
