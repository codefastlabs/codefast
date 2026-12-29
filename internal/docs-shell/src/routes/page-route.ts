/** The loader and the head of the routes that open an authored page, the same on every site. */

import { componentSlug } from "@internal/docs-content/paths";
import { notFound } from "@tanstack/react-router";
import { apiPages } from "virtual:docs-api/index";

import { apiPageModule } from "#data/api-loader";
import type { DocsPageData } from "#data/page-loader";
import { loadDocsPage } from "#data/page-loader";
import type { PageHead } from "#routes/head";
import { pageHead } from "#routes/head";
import type { DocsRouterContext } from "#routes/router-options";
import type { SiteId } from "#site/site-origin";

/**
 * What a page route's loader reads of what the router hands it.
 *
 * @since 0.0.4
 */
export interface PageLoaderContext {
  readonly context: Pick<DocsRouterContext, "docs">;
  readonly location: { readonly pathname: string };
}

/** The path of a location without a slash at its end. */
function pathOf({ pathname }: PageLoaderContext["location"]): string {
  return pathname === "/" ? pathname : pathname.replace(/\/$/, "");
}

/**
 * A docs route's loader: the page at the route's path in the language of the address, with its demos, or the 404.
 *
 * @since 0.0.4
 */
export async function loadPage({ context: { docs }, location }: PageLoaderContext): Promise<DocsPageData> {
  const path = pathOf(location);
  const page = docs.manifest.pages.find((candidate) => candidate.url === path);

  if (!page) {
    throw notFound();
  }

  return loadDocsPage(page, docs);
}

/**
 * A component page route's loader: {@link loadPage}, and the API page it shares its slug with, whose exports give its
 * part count; the 404 when either is missing.
 *
 * @since 0.0.4
 */
export async function loadComponentPage(given: PageLoaderContext): Promise<DocsPageData> {
  const slug = componentSlug(pathOf(given.location));

  if (apiPages[slug] === undefined) {
    throw notFound();
  }

  const [data] = await Promise.all([loadPage(given), apiPageModule(slug).load()]);

  return data;
}

/**
 * What a page route's head reads of what the router hands it.
 *
 * @since 0.0.4
 */
export interface PageHeadContext {
  readonly loaderData?: DocsPageData | undefined;
  readonly match: { readonly context: Pick<DocsRouterContext, "messages"> };
}

/**
 * Makes the `head()` of a site's page routes, from the page their loader found; a 404 has none.
 *
 * @since 0.0.4
 */
export function pageRouteHead(site: SiteId): (given: PageHeadContext) => Partial<PageHead> {
  return ({ loaderData, match }) => {
    if (loaderData === undefined) {
      return {};
    }

    const { description, lang, title, translations, url } = loaderData.page;

    return pageHead({
      description,
      language: lang ?? match.context.messages.language,
      path: url,
      site,
      title,
      translations,
    });
  };
}
