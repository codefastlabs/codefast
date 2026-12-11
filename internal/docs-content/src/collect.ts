import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { VFile } from "vfile";
import * as z from "zod";

import { readFrontmatter } from "#frontmatter";
import type { Frontmatter } from "#frontmatter";
import { collectHeadings } from "#headings";
import type { TocEntry } from "#headings";
import { stringProp } from "#literal-props";

/**
 * The folder under `docs/` that holds browser demos rather than pages.
 *
 * @since 0.0.0
 */
export const DEMOS_FOLDER = "demos";

/**
 * A folder's `meta.json`.
 *
 * @since 0.0.0
 */
export interface FolderMeta {
  /** One line on what the folder holds, shown under its heading on the section's index page. */
  description?: string | undefined;
  pages: Array<string>;
  title?: string | undefined;
}

/**
 * The `meta.json` beside each folder's pages: its title and the order of its pages and subfolders.
 *
 * @since 0.0.0
 */
export const folderMetaSchema: z.ZodType<FolderMeta> = z.strictObject({
  description: z.string().min(1).optional(),
  pages: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a page or folder name in kebab-case")).min(1),
  title: z.string().min(1).optional(),
});

/**
 * One authored page under `docs/`.
 *
 * @since 0.0.0
 */
export interface DocPage {
  /** The demos the page names, so a route can load them with the page and prerender no pending boundary. */
  readonly demos: ReadonlyArray<string>;
  /** Absolute path of the `.mdx` file. */
  readonly file: string;
  readonly frontmatter: Frontmatter;
  /** The page's path relative to `docs/`, without `.mdx`, as GitHub shows it. */
  readonly sourcePath: string;
  /** Titles of the folders above the page, outermost first. */
  readonly section: ReadonlyArray<string>;
  /** The page's id: its path under `docs/` without `.mdx`, `index` dropped; `""` for the home page. */
  readonly slug: string;
  readonly toc: ReadonlyArray<TocEntry>;
  /** The page's URL path on its site. */
  readonly url: string;
}

/**
 * A page in the nav tree.
 *
 * @since 0.0.0
 */
export interface NavPage {
  readonly title: string;
  readonly type: "page";
  readonly url: string;
}

/**
 * A folder in the nav tree; `url` is set when the folder has an `index.mdx`.
 *
 * @since 0.0.0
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
 * @since 0.0.0
 */
export type NavNode = NavFolder | NavPage;

/**
 * What a site needs to know about its package's docs without compiling a page.
 *
 * @since 0.0.0
 */
export interface DocsCollection {
  readonly demoNames: ReadonlySet<string>;
  readonly pages: ReadonlyArray<DocPage>;
  readonly tree: ReadonlyArray<NavNode>;
}

/**
 * Options for {@link collectDocs}.
 *
 * @since 0.0.0
 */
export interface CollectDocsOptions {
  /** Absolute path of a package's `docs/` folder. */
  readonly docsDir: string;
}

/**
 * Reads every page's frontmatter and headings and every `meta.json` under `docs/`, and builds the nav tree.
 *
 * @throws When a page's frontmatter fails its schema, or a folder's `meta.json` is missing, invalid, lists a name with
 *   no page or folder, or leaves a page out.
 *
 * @since 0.0.0
 */
export function collectDocs(options: CollectDocsOptions): DocsCollection {
  const { docsDir } = options;
  const pages: Array<DocPage> = [];
  const tree = readFolder(docsDir, docsDir, [], pages);
  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const demoNames = new Set(
    existsSync(demosDir)
      ? readdirSync(demosDir)
          .filter((entry) => entry.endsWith(".tsx"))
          .map((entry) => entry.slice(0, -".tsx".length))
      : [],
  );

  return { demoNames, pages, tree };
}

function readFolder(
  docsDir: string,
  folder: string,
  section: ReadonlyArray<string>,
  pages: Array<DocPage>,
): Array<NavNode> {
  const meta = readFolderMeta(docsDir, folder);
  const entries = readdirSync(folder, { withFileTypes: true });
  const pageNames = new Set(
    entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mdx")).map((entry) => entry.name.slice(0, -4)),
  );
  const folderNames = new Set(
    entries
      .filter((entry) => entry.isDirectory() && !(folder === docsDir && entry.name === DEMOS_FOLDER))
      .map((entry) => entry.name),
  );
  const metaFile = path.relative(docsDir, path.join(folder, "meta.json"));

  if (meta.pages.includes("index")) {
    throw new Error(`${metaFile}: "index" is the folder's own page and is not listed in "pages"`);
  }

  for (const name of pageNames) {
    if (name !== "index" && !meta.pages.includes(name)) {
      throw new Error(`${metaFile}: page "${name}.mdx" is not listed in "pages"`);
    }
  }

  for (const name of folderNames) {
    if (!meta.pages.includes(name)) {
      throw new Error(`${metaFile}: folder "${name}" is not listed in "pages"`);
    }
  }

  const nodes: Array<NavNode> = [];

  for (const name of meta.pages) {
    if (pageNames.has(name)) {
      const page = readPage(docsDir, path.join(folder, `${name}.mdx`), section);

      pages.push(page);
      nodes.push({ title: page.frontmatter.title, type: "page", url: page.url });
    } else if (folderNames.has(name)) {
      const child = path.join(folder, name);
      const childMeta = readFolderMeta(docsDir, child);

      if (childMeta.title === undefined) {
        throw new Error(`${path.relative(docsDir, path.join(child, "meta.json"))}: a folder's meta.json has a "title"`);
      }

      const indexFile = path.join(child, "index.mdx");
      const index = existsSync(indexFile) ? readPage(docsDir, indexFile, section) : undefined;

      if (index) {
        pages.push(index);
      }

      nodes.push({
        children: readFolder(docsDir, child, [...section, childMeta.title], pages),
        description: childMeta.description,
        name,
        title: childMeta.title,
        type: "folder",
        url: index?.url,
      });
    } else {
      throw new Error(`${metaFile}: "${name}" names no page or folder`);
    }
  }

  if (folder === docsDir && pageNames.has("index")) {
    pages.unshift(readPage(docsDir, path.join(folder, "index.mdx"), section));
  }

  return nodes;
}

function readFolderMeta(docsDir: string, folder: string): FolderMeta {
  const file = path.join(folder, "meta.json");
  const relative = path.relative(docsDir, file);

  if (!existsSync(file)) {
    throw new Error(`${relative}: every folder under docs/ has a meta.json`);
  }

  const result = folderMetaSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));

  if (!result.success) {
    throw new Error(`${relative}:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}

/**
 * Parses one page's frontmatter and headings, failing with the page's position on invalid frontmatter.
 *
 * @since 0.0.0
 */
export function readPage(docsDir: string, file: string, section: ReadonlyArray<string>): DocPage {
  const vfile = new VFile({ path: file, value: readFileSync(file, "utf8") });
  const tree: Root = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm).use(remarkMdx).parse(vfile);
  const frontmatter = readFrontmatter(tree, vfile);
  const sourcePath = path.relative(docsDir, file).split(path.sep).join("/").slice(0, -".mdx".length);
  const slug = sourcePath === "index" ? "" : sourcePath.replace(/\/index$/, "");

  const demos = new Set<string>();

  visit(tree, "mdxJsxFlowElement", (element: MdxJsxFlowElement) => {
    const name = stringProp(element, "name");

    if (name !== undefined && (element.name === "ComponentPreview" || element.name === "ComponentSource")) {
      demos.add(name);
    }
  });

  return {
    demos: [...demos],
    file,
    frontmatter,
    section,
    slug,
    sourcePath,
    toc: collectHeadings(tree, file),
    url: `/${slug}`,
  };
}
