/**
 * The language every page is written in first, which a page with no translation yet is shown in.
 *
 * @since 0.0.4
 */
export const SOURCE_LANGUAGE = "en";

/**
 * The address of a path in one of a site's languages: English keeps the path, another language goes before it, `/vi` for
 * the home and `/vi/guides` for a page. The path may end in a query or a fragment.
 *
 * @since 0.0.4
 */
export function languagePath(language: string, path: string): string {
  return language === SOURCE_LANGUAGE ? path : `/${language}${path.replace(/^\/(?=$|[?#])/, "")}`;
}

/**
 * What an address names: one of `languages`, English when it starts with none of them, and the path in it, the same in
 * every language.
 *
 * @since 0.0.4
 */
export function splitAddress<Language extends string>(
  address: string,
  languages: ReadonlyArray<Language>,
): { readonly language: Language | typeof SOURCE_LANGUAGE; readonly path: string } {
  const [, first, ...segments] = address.split("/");
  const language = languages.find((candidate) => candidate === first);

  return language === undefined
    ? { language: SOURCE_LANGUAGE, path: address }
    : { language, path: `/${segments.join("/")}` };
}

/**
 * The URL path that serves a page as Markdown, in the language it is written in.
 *
 * @since 0.0.1
 */
export function markdownPath(slug: string, language: string = SOURCE_LANGUAGE): string {
  return languagePath(language, slug === "" ? "/index.md" : `/${slug}.md`);
}

/**
 * A component page's slug: the last segment of its URL, which is its API page's slug too.
 *
 * @since 0.0.1
 */
export function componentSlug(url: string): string {
  return url.slice(url.lastIndexOf("/") + 1);
}
