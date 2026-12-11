import type { DocPage } from "#collect";

/**
 * What the command palette lists for a page before the full-text index loads.
 *
 * @since 0.0.0
 */
export interface SearchRecord {
  readonly description: string;
  readonly headings: ReadonlyArray<{ readonly id: string; readonly title: string }>;
  /** Folder titles above the page, joined for display. */
  readonly section: string;
  readonly title: string;
  readonly url: string;
}

/**
 * Builds the search metadata for a site's pages, in nav order.
 *
 * @since 0.0.0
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
