import { notFound } from "@tanstack/react-router";
import { apiPages } from "virtual:docs-api/index";

import { apiPageModule } from "#api-loader";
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

/**
 * A component page route's loader body: the page at `path` with its demos, and the API page it shares its slug with,
 * whose exports give its part count; the 404 when either is missing.
 *
 * @since 0.0.1
 */
export async function loadComponentPageAt(path: string): Promise<DocsPageData> {
  const page = findPage(path);
  const slug = path.replace(/\/$/, "").split("/").at(-1) ?? "";

  if (!page || apiPages[slug] === undefined) {
    throw notFound();
  }

  const [data] = await Promise.all([loadDocsPage(page), apiPageModule(slug)]);

  return data;
}
