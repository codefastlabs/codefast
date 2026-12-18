import { siteEntry } from "#site-config";
import type { SiteId } from "#site-origin";

/**
 * Options for {@link pageHead}.
 *
 * @since 0.0.1
 */
export interface PageHeadOptions {
  readonly description: string;
  /** The page's URL path. */
  readonly path: string;
  readonly site: SiteId;
  readonly title: string;
}

/**
 * What a leaf route's `head()` returns: title, description, Open Graph and the canonical link.
 *
 * @remarks
 * Call it only from leaf routes: a parent's `links` cannot be overridden by a child, so a canonical set higher up would
 * ship twice.
 *
 * @since 0.0.1
 */
export function pageHead(options: PageHeadOptions): {
  links: Array<{ href: string; rel: string }>;
  meta: Array<Record<string, string>>;
} {
  const site = siteEntry(options.site);
  const siteName = site.packageName ?? "Codefast";
  const title = options.path === "/" ? options.title : `${options.title} — ${siteName}`;
  const canonical = `${site.url}${options.path === "/" ? "" : options.path}`;

  return {
    links: [{ href: canonical || site.url, rel: "canonical" }],
    meta: [
      { title },
      { content: options.description, name: "description" },
      { content: title, property: "og:title" },
      { content: options.description, property: "og:description" },
      { content: canonical || site.url, property: "og:url" },
      { content: siteName, property: "og:site_name" },
      { content: "website", property: "og:type" },
    ],
  };
}
