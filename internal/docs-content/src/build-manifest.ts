import { SOURCE_LANGUAGE } from "#language";
import type { DocsManifest } from "#manifest";
import type { DocsPages } from "#translation";

/**
 * What a site's browser code gets of its docs: each page without its file, its headings and the nav tree.
 *
 * @param docs - The site's pages in one language.
 * @param language - That language, which a page written in another one is marked against.
 *
 * @since 0.0.1
 */
export function buildManifest({ pages, tree }: DocsPages, language: string = SOURCE_LANGUAGE): DocsManifest {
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
      url: page.url,
    })),
    tree,
  };
}
