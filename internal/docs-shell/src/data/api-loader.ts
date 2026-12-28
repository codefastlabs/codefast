import type { ApiPage, ApiPageSummary } from "@internal/docs-api/model";
import { notFound } from "@tanstack/react-router";
import { apiIndex, apiPages } from "virtual:docs-api/index";

import { categoryId } from "#data/component-catalog";
import type { SplitModule } from "#lib/module-cache";
import { moduleCache } from "#lib/module-cache";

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

/**
 * The module of an API page.
 *
 * @since 0.0.1
 */
export const apiPageModule: (slug: string) => SplitModule<{ default: ApiPage }> = moduleCache(apiPages, "API page");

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

  await apiPageModule(slug).load();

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
