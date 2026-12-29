import type { MDXContent } from "mdx/types";
import type { ComponentType, ReactNode } from "react";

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
  /** The language of the title where it is not the tree's own: that of a page with no translation yet. */
  readonly lang?: string | undefined;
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
 * A compiled page module: the MDX component plus the data the compiler exports beside it.
 *
 * @since 0.0.1
 */
export interface PageModule {
  readonly default: MDXContent;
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
 * repository root, each region the file marks, highlighted, by name, the site's own code block, for code the demo
 * writes as it runs, and the version of the site's package. A `Specimen` hands its demo the version alone.
 *
 * @since 0.0.1
 */
export interface DemoComponentProps {
  readonly CodeBlock?: ComponentType<DemoCodeBlockProps> | undefined;
  readonly path?: string | undefined;
  readonly regions?: Readonly<Record<string, ReactNode>> | undefined;
  readonly source?: ReactNode;
  readonly version?: string | undefined;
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
  /** The language the page is written in where it is not the manifest's own: that of a page with no translation yet. */
  readonly lang?: string | undefined;
  /** The description with its `backtick` spans, when it names code; the page header shows it. */
  readonly lead?: string | undefined;
  readonly section: ReadonlyArray<string>;
  readonly slug: string;
  /** The page's path under `docs/` without `.mdx`, for "Edit on GitHub". */
  readonly sourcePath: string;
  readonly title: string;
  /** The languages the page is translated into, as language tags; a page in English alone has none. */
  readonly translations?: ReadonlyArray<string> | undefined;
  readonly url: string;
}

/**
 * One heading of a page, which the command palette lists before the full-text index loads.
 *
 * @since 0.0.1
 */
export type PageHeading = Pick<TocEntry, "id" | "title">;

/**
 * Everything a site knows about its docs at runtime: pages in nav order, their headings and the nav tree.
 *
 * @since 0.0.1
 */
export interface DocsManifest {
  /** Each page's headings, by its slug. */
  readonly headings: Readonly<Record<string, ReadonlyArray<PageHeading>>>;
  readonly pages: ReadonlyArray<ManifestPage>;
  readonly tree: ReadonlyArray<NavNode>;
}

/**
 * A lazy import of one module, so each page and each demo is its own chunk.
 *
 * @since 0.0.1
 */
export type ModuleLoader<Module> = () => Promise<Module>;

/**
 * A site's pages in one language beyond English: the manifest of them all, and the chunk of each translated one by its
 * slug. A page with no translation yet has none, since its chunk is the English one.
 *
 * @since 0.0.4
 */
export interface TranslationModule {
  readonly manifest: DocsManifest;
  readonly pages: Readonly<Record<string, ModuleLoader<PageModule>>>;
}
