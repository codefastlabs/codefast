import { notFound } from "@tanstack/react-router";

import { findPage, loadDocsPage } from "#page-loader";
import type { DocsPageData } from "#page-loader";

/**
 * A docs route's loader body: the page at `path`, loaded with its demos, or the 404.
 *
 * @since 0.0.1
 */
export async function loadPageAt(path: string): Promise<DocsPageData> {
  const page = findPage(path);

  if (!page) {
    throw notFound();
  }

  return loadDocsPage(page);
}
