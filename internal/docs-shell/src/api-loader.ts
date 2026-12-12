import type { ApiPage, ApiPageSummary } from "@internal/docs-api/model";
import { notFound } from "@tanstack/react-router";
import { apiIndex, apiPages } from "virtual:docs-api/index";

import { track } from "#page-loader";
import type { TrackedPromise } from "#page-loader";

/**
 * The URL path of the API overview; each API page sits under it at its outline slug.
 */
export const API_PATH = "/api";

/**
 * The API category that holds what a package exports beside its components: the home page's building-blocks section
 * links it, so the category cards leave it out.
 */
export const BUILDING_BLOCKS_CATEGORY = "Building blocks";

/**
 * The id the API overview gives a category's group, so a page links it as `/api#<id>`.
 */
export function apiCategoryId(title: string): string {
  return title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
}

/**
 * What an API page route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 */
export interface ApiPageData {
  readonly description: string;
  readonly slug: string;
  readonly title: string;
}

const pageModules = new Map<string, TrackedPromise<{ default: ApiPage }>>();

/**
 * Starts loading an API page's chunk, once.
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
 */
export function loadApiIndex(): { readonly description: string } {
  if (apiIndex === null) {
    throw notFound();
  }

  return { description: `Everything ${apiIndex.packageName} exports, one page per area.` };
}

/**
 * Every API page in outline order, with the category it sits in, for the nav and the pager.
 */
export function apiPageList(): ReadonlyArray<ApiPageSummary & { readonly category: string; readonly url: string }> {
  return (apiIndex?.categories ?? []).flatMap((category) =>
    category.pages.map((page) => ({ ...page, category: category.title, url: `${API_PATH}/${page.slug}` })),
  );
}
