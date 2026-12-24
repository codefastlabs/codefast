import type { MDXContent } from "mdx/types";
import type { ComponentType, ReactNode } from "react";

import type { Frontmatter } from "#frontmatter";

/**
 * One entry of a page's table of contents.
 *
 * @since 0.0.1
 */
export interface TocEntry {
  readonly depth: 2 | 3;
  readonly id: string;
  readonly title: string;
}

/**
 * A page in the nav tree.
 *
 * @since 0.0.1
 */
export interface NavPage {
  readonly title: string;
  readonly type: "page";
  readonly url: string;
}

/**
 * A folder in the nav tree; `url` is set when the folder has an `index.mdx`.
 *
 * @since 0.0.1
 */
export interface NavFolder {
  readonly children: ReadonlyArray<NavNode>;
  readonly description?: string | undefined;
  readonly name: string;
  readonly title: string;
  readonly type: "folder";
  readonly url?: string | undefined;
}

/**
 * A node of the nav tree.
 *
 * @since 0.0.1
 */
export type NavNode = NavFolder | NavPage;

/**
 * What the command palette lists for a page before the full-text index loads.
 *
 * @since 0.0.1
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
 * A compiled page module: the MDX component plus the data the compiler exports beside it.
 *
 * @since 0.0.1
 */
export interface PageModule {
  readonly default: MDXContent;
  readonly frontmatter: Frontmatter;
  readonly toc: ReadonlyArray<TocEntry>;
}

/**
 * Props of the block a site draws code in.
 *
 * @since 0.0.1
 */
export interface DemoCodeBlockProps {
  /** The code as shown, colored or not. */
  readonly children: ReactNode;
  /** The code as copied. */
  readonly code: string;
  /** The file name in the block's header. */
  readonly label: string;
}

/**
 * What a `Demo` hands its component: the highlighted code of the file its `source` names, that file's path from the
 * repository root, each region the file marks, highlighted, by name, and the site's own code block, for code the demo
 * writes as it runs.
 *
 * @since 0.0.1
 */
export interface DemoComponentProps {
  readonly CodeBlock?: ComponentType<DemoCodeBlockProps> | undefined;
  readonly path?: string | undefined;
  readonly regions?: Readonly<Record<string, ReactNode>> | undefined;
  readonly source?: ReactNode;
}

/**
 * A demo module from `docs/demos/`: the component it renders and, optionally, `shows`, the import paths of the
 * components it shows, which a tag counts.
 *
 * @since 0.0.1
 */
export interface DemoModule {
  readonly default: ComponentType<DemoComponentProps>;
  readonly shows?: ReadonlyArray<string> | undefined;
}

/**
 * A page as the site's routes, nav and sitemap see it, without its body.
 *
 * @since 0.0.1
 */
export interface ManifestPage {
  readonly apis?: ReadonlyArray<string> | undefined;
  /** The demos the page names; a route loads them with the page. */
  readonly demos: ReadonlyArray<string>;
  readonly description: string;
  /** The description with its `backtick` spans, when it names code; the page header shows it. */
  readonly lead?: string | undefined;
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
 * @since 0.0.1
 */
export interface DocsManifest {
  readonly pages: ReadonlyArray<ManifestPage>;
  readonly search: ReadonlyArray<SearchRecord>;
  readonly tree: ReadonlyArray<NavNode>;
}

/**
 * A lazy import of one module, so each page and each demo is its own chunk.
 *
 * @since 0.0.1
 */
export type ModuleLoader<Module> = () => Promise<Module>;
