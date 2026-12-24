import type { DocPage } from "#collect";
import type { SearchRecord } from "#manifest";

/**
 * Builds the search metadata for a site's pages, in nav order.
 *
 * @since 0.0.1
 */
export function buildSearchRecords(pages: ReadonlyArray<DocPage>): Array<SearchRecord> {
  return pages.map((page) => ({
    description: page.frontmatter.description,
    headings: page.toc.map(({ id, title }) => ({ id, title })),
    section: page.section.join(" / "),
    title: page.frontmatter.title,
    url: page.url,
  }));
}
