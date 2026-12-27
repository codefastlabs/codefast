import type { DocsCollection } from "#collect";
import { docsIn } from "#collect";
import type { DocsManifest } from "#manifest";
import { SOURCE_LANGUAGE } from "#paths";

/**
 * What a site's browser code gets of its docs: each page without its file, its headings and the nav tree.
 *
 * @param docs - The site's pages in all its languages.
 * @param language - The language of the manifest, which a page written in another one is marked against.
 *
 * @since 0.0.1
 */
export function buildManifest(
  docs: Pick<DocsCollection, "pages" | "translations" | "tree">,
  language: string = SOURCE_LANGUAGE,
): DocsManifest {
  const { pages, tree } = docsIn(docs, language);

  return {
    headings: Object.fromEntries(pages.map((page) => [page.slug, page.toc.map(({ id, title }) => ({ id, title }))])),
    pages: pages.map((page) => ({
      apis: page.frontmatter.apis,
      demos: page.demos,
      description: page.frontmatter.description,
      lang: page.language === language ? undefined : page.language,
      lead: page.frontmatter.lead,
      section: page.section,
      slug: page.slug,
      sourcePath: page.sourcePath,
      title: page.frontmatter.title,
      translations: translationsOf(page.url, docs),
      url: page.url,
    })),
    tree,
  };
}

/** The languages the page at `url` is translated into, or nothing when it is in English alone. */
function translationsOf(
  url: string,
  { translations }: Pick<DocsCollection, "translations">,
): ReadonlyArray<string> | undefined {
  const languages = [...translations]
    .filter(([language, { pages }]) => pages.some((page) => page.url === url && page.language === language))
    .map(([language]) => language);

  return languages.length === 0 ? undefined : languages;
}
