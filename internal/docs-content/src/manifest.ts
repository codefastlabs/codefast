import type { MDXContent } from "mdx/types";

import type { NavNode } from "#collect";
import type { Frontmatter } from "#frontmatter";
import type { TocEntry } from "#headings";
import type { SearchRecord } from "#search";

/**
 * A compiled page module: the MDX component plus the data the compiler exports beside it.
 *
 * @since 0.0.0
 */
export interface PageModule {
  readonly default: MDXContent;
  readonly frontmatter: Frontmatter;
  readonly toc: ReadonlyArray<TocEntry>;
}

/**
 * A page as the site's routes, nav and sitemap see it, without its body.
 *
 * @since 0.0.0
 */
export interface ManifestPage {
  readonly apis?: ReadonlyArray<string> | undefined;
  /** The demos the page names; a route loads them with the page. */
  readonly demos: ReadonlyArray<string>;
  readonly description: string;
  readonly section: ReadonlyArray<string>;
  readonly slug: string;
  /** The page's path under `docs/` without `.mdx`, for "Edit on GitHub". */
  readonly sourcePath: string;
  readonly title: string;
  readonly url: string;
}

/**
 * Everything a site knows about its docs at runtime: pages in nav order, search metadata and the nav tree.
 *
 * @since 0.0.0
 */
export interface DocsManifest {
  readonly pages: ReadonlyArray<ManifestPage>;
  readonly search: ReadonlyArray<SearchRecord>;
  readonly tree: ReadonlyArray<NavNode>;
}

/**
 * A lazy import of one module, so each page and each demo is its own chunk.
 *
 * @since 0.0.0
 */
export type ModuleLoader<Module> = () => Promise<Module>;
