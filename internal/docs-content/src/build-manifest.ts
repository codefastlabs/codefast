import type { DocsCollection } from "#collect";
import type { DocsManifest } from "#manifest";

/**
 * What a site's browser code gets of its docs: each page without its file, its headings and the nav tree.
 *
 * @since 0.0.1
 */
export function buildManifest({ pages, tree }: Pick<DocsCollection, "pages" | "tree">): DocsManifest {
  return {
    headings: Object.fromEntries(pages.map((page) => [page.slug, page.toc.map(({ id, title }) => ({ id, title }))])),
    pages: pages.map((page) => ({
      apis: page.frontmatter.apis,
      demos: page.demos,
      description: page.frontmatter.description,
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
