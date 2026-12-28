import type { ApiPageSummary } from "@internal/docs-api/model";
import { notFound } from "@tanstack/react-router";
import { apiIndex } from "virtual:docs-api/index";

import {
  categoryId,
  COMPONENTS_PATH,
  componentCategories,
  componentCount,
  componentDemo,
  componentPageUrl,
} from "#data/component-catalog";
import { demoModule } from "#data/page-loader";
import { fold } from "#search/search-index";

/**
 * How many cards a category shows before "Show all".
 *
 * @since 0.0.1
 */
export const GALLERY_FIRST_CARDS = 6;

/**
 * One gallery entry: a component page of the API outline and the category it sits in.
 *
 * @since 0.0.1
 */
export interface GalleryEntry extends ApiPageSummary {
  readonly category: string;
}

/**
 * One choice of the category rail: a category, or the list of every component, with its page and how many it holds.
 *
 * @since 0.0.1
 */
export interface GalleryCategory {
  readonly count: number;
  /** The category's name in the API outline; the list of every component has none. */
  readonly name?: string | undefined;
  /** The category's component pages in outline order, which a component page's navigation lists; else empty. */
  readonly pages: ReadonlyArray<{ readonly title: string; readonly url: string }>;
  readonly url: string;
}

/**
 * The gallery's choices, every component first, and its entries A to Z, from the API outline's component categories.
 *
 * @since 0.0.1
 */
export function galleryModel(
  categories: ReadonlyArray<{ readonly pages: ReadonlyArray<ApiPageSummary>; readonly title: string }>,
): { readonly categories: Array<GalleryCategory>; readonly entries: Array<GalleryEntry> } {
  const components = componentCategories(categories);
  const entries = components
    .flatMap((category) => category.pages.map((page) => ({ ...page, category: category.title })))
    .toSorted((a, b) => a.title.localeCompare(b.title, "en"));

  return {
    categories: [
      { count: componentCount(categories), pages: [], url: COMPONENTS_PATH },
      ...components.map((category) => ({
        count: category.pages.length,
        name: category.title,
        pages: category.pages.map((page) => ({
          title: page.title,
          url: componentPageUrl(category.title, page.slug),
        })),
        url: `${COMPONENTS_PATH}/${categoryId(category.title)}`,
      })),
    ],
    entries,
  };
}

/**
 * Loads the demos of the cards a gallery page shows first, so their thumbnails prerender with no pending boundary; the
 * rest load when "Show all" or a filter reveals them.
 */
async function loadFirstDemos(entries: ReadonlyArray<GalleryEntry>): Promise<void> {
  await Promise.all(entries.slice(0, GALLERY_FIRST_CARDS).map((entry) => demoModule(componentDemo(entry.slug)).load()));
}

/**
 * The gallery route's loader body: the first demos of every component, A to Z.
 *
 * @since 0.0.1
 */
export async function loadGallery(): Promise<void> {
  await loadFirstDemos(galleryModel(apiIndex?.categories ?? []).entries);
}

/**
 * What a gallery category route's loader returns: serializable, so it dehydrates into the prerendered HTML.
 *
 * @since 0.0.1
 */
export interface GalleryCategoryData {
  /** The category's id under {@link COMPONENTS_PATH}. */
  readonly id: string;
  readonly name: string;
}

/**
 * A gallery category route's loader body: the category with its first demos loaded, or the 404.
 *
 * @since 0.0.1
 */
export async function loadGalleryCategory(id: string): Promise<GalleryCategoryData> {
  const { categories, entries } = galleryModel(apiIndex?.categories ?? []);
  const name = categories.find((category) => category.url === `${COMPONENTS_PATH}/${id}`)?.name;

  if (name === undefined) {
    throw notFound();
  }

  await loadFirstDemos(entries.filter((entry) => entry.category === name));

  return { id, name };
}

/**
 * Whether an entry matches the filter: its title, its description or one of its exports, as search compares them.
 *
 * @since 0.0.1
 */
export function matchesEntry(entry: GalleryEntry, query: string): boolean {
  const needle = fold(query.trim());

  return (
    needle === "" || [entry.title, entry.description, ...entry.exports].some((text) => fold(text).includes(needle))
  );
}
