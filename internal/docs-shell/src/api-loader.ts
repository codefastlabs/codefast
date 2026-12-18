import type { ApiPage, ApiPageSummary } from "@internal/docs-api/model";
import { notFound } from "@tanstack/react-router";
import { apiIndex, apiPages } from "virtual:docs-api/index";

import { categoryId } from "#component-catalog";
import { track } from "#page-loader";
import type { TrackedPromise } from "#page-loader";

/**
 * The URL path of the API overview; each API page sits under it at its outline slug.
 *
 * @since 0.0.1
 */
export const API_PATH = "/api";

/**
 * The id the API overview gives a category's group, so a page links it as `/api#<id>`.
 *
 * @since 0.0.1
 */
export function apiCategoryId(title: string): string {
  return categoryId(title);
}

/**
 * What an API page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface ApiPageData {
  readonly description: string;
  readonly slug: string;
  readonly title: string;
}

const pageModules = new Map<string, TrackedPromise<{ default: ApiPage }>>();

/**
 * Starts loading an API page's chunk, once.
 *
 * @since 0.0.1
 */
export function apiPageModule(slug: string): TrackedPromise<{ default: ApiPage }> {
  let module = pageModules.get(slug);

  if (!module) {
    const load = apiPages[slug];

    if (!load) {
      throw new Error(`No API page "${slug}"`);
    }

    module = track(load());
    pageModules.set(slug, module);
  }

  return module;
}

/**
 * An API page route's loader body: the page's chunk, loaded before render, or the 404.
 *
 * @since 0.0.1
 */
export async function loadApiPage(slug: string): Promise<ApiPageData> {
  const summary = apiPageList().find((page) => page.slug === slug);

  if (summary === undefined || apiPages[slug] === undefined) {
    throw notFound();
  }

  await apiPageModule(slug);

  return { description: summary.description, slug, title: summary.title };
}

/**
 * The API overview route's loader body: the 404 on a site without an API reference.
 *
 * @since 0.0.1
 */
export function loadApiIndex(): { readonly description: string } {
  if (apiIndex === null) {
    throw notFound();
  }

  return { description: `Everything ${apiIndex.packageName} exports, one page per area.` };
}

/**
 * Every API page in outline order, with the category it sits in, for the nav and the pager.
 *
 * @since 0.0.1
 */
export function apiPageList(): ReadonlyArray<ApiPageSummary & { readonly category: string; readonly url: string }> {
  return (apiIndex?.categories ?? []).flatMap((category) =>
    category.pages.map((page) => ({ ...page, category: category.title, url: `${API_PATH}/${page.slug}` })),
  );
}
