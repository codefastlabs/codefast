import { languagePath, SOURCE_LANGUAGE } from "@internal/docs-content/paths";

import { LINK_PREVIEW } from "#site/brand";
import { siteEntry } from "#site/site-config";
import type { SiteId } from "#site/site-origin";

/**
 * Options for {@link pageHead}.
 *
 * @since 0.0.1
 */
export interface PageHeadOptions {
  readonly description: string;
  /** The language the page is written in, as a language tag; English without this. */
  readonly language?: string | undefined;
  /** The page's URL path, the same in every language. */
  readonly path: string;
  readonly site: SiteId;
  readonly title: string;
  /** The languages the page is translated into, as language tags. */
  readonly translations?: ReadonlyArray<string> | undefined;
}

/**
 * What {@link pageHead} gives a route.
 *
 * @since 0.0.4
 */
export interface PageHead {
  links: Array<{ href: string; hrefLang?: string; rel: string }>;
  meta: Array<Record<string, string>>;
}

/**
 * What a leaf route's `head()` returns: title, description, Open Graph with the site's link preview, the canonical link
 * and, for a page in several languages, a link to it in each.
 *
 * @remarks
 * Call it only from leaf routes: a parent's `links` cannot be overridden by a child, so a canonical set higher up would
 * ship twice.
 *
 * @since 0.0.1
 */
export function pageHead(options: PageHeadOptions): PageHead {
  const { language = SOURCE_LANGUAGE, path, translations = [] } = options;
  const site = siteEntry(options.site);
  const siteName = site.packageName ?? "Codefast";
  // A home's own title is a slogan, and a narrow tab shows the first words only.
  const title = path === "/" ? `${siteName} — ${options.title}` : `${options.title} — ${siteName}`;
  const address = (tag: string): string => {
    const localized = languagePath(tag, path);

    return `${site.url}${localized === "/" ? "" : localized}`;
  };
  const canonical = address(language);
  const alternate = (hrefLang: string, tag: string = hrefLang) => ({ href: address(tag), hrefLang, rel: "alternate" });
  const alternates =
    translations.length === 0
      ? []
      : [
          alternate(SOURCE_LANGUAGE),
          ...translations.map((tag) => alternate(tag)),
          // Where a reader of any other language goes.
          alternate("x-default", SOURCE_LANGUAGE),
        ];

  return {
    links: [{ href: canonical, rel: "canonical" }, ...alternates],
    meta: [
      { title },
      { content: options.description, name: "description" },
      { content: title, property: "og:title" },
      { content: options.description, property: "og:description" },
      { content: canonical, property: "og:url" },
      { content: siteName, property: "og:site_name" },
      { content: "website", property: "og:type" },
      { content: `${site.url}${languagePath(language, LINK_PREVIEW.path)}`, property: "og:image" },
      { content: String(LINK_PREVIEW.width), property: "og:image:width" },
      { content: String(LINK_PREVIEW.height), property: "og:image:height" },
      { content: siteName, property: "og:image:alt" },
      // Without it X shows the picture as a small square.
      { content: "summary_large_image", name: "twitter:card" },
    ],
  };
}
