import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import GithubSlugger from "github-slugger";
import type { Heading, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
// Loads the `hProperties` field mdast-util-to-hast adds to mdast node data.
import type {} from "mdast-util-to-hast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";
import * as z from "zod";

/**
 * One entry of a page's table of contents.
 *
 * @since 0.0.0
 */
export interface TocEntry {
  readonly depth: 2 | 3;
  readonly id: string;
  readonly title: string;
}

/**
 * Gives every heading the id GitHub would, and records the `##` and `###` headings as the page's TOC.
 *
 * @remarks
 * One slugger per page, so `#anchor` links resolve the same on the site and on GitHub.
 *
 * @since 0.0.0
 */
export function remarkHeadingIds() {
  return (tree: Root, file: VFile): void => {
    file.data.toc = collectHeadings(tree, file.path);
  };
}

/**
 * Assigns heading ids in place and returns the TOC entries, for callers outside a unified pipeline.
 *
 * @param tree - The page's mdast, whose headings get their ids.
 * @param file - The page's `.mdx` path; with it, a `<SectionIndex />` adds one entry per group it draws.
 *
 * @since 0.0.0
 */
export function collectHeadings(tree: Root, file?: string): Array<TocEntry> {
  const slugger = new GithubSlugger();
  const toc: Array<TocEntry> = [];

  visit(tree, (node: Root | RootContent) => {
    if (node.type === "heading") {
      collectHeading(node, slugger, toc);
    } else if (node.type === "mdxJsxFlowElement" && isSectionIndex(node) && file !== undefined) {
      toc.push(...sectionIndexToc(file));
    }
  });

  return toc;
}

function collectHeading(heading: Heading, slugger: GithubSlugger, toc: Array<TocEntry>): void {
  const title = mdastToString(heading);
  const id = slugger.slug(title);

  heading.data = { ...heading.data, hProperties: { ...heading.data?.hProperties, id } };

  if (heading.depth === 2 || heading.depth === 3) {
    toc.push({ depth: heading.depth, id, title });
  }
}

function isSectionIndex(element: MdxJsxFlowElement): boolean {
  return element.name === "SectionIndex";
}

const folderMetaSchema = z.object({ pages: z.array(z.string()), title: z.string().optional() });

/**
 * The groups a `<SectionIndex />` on `file` draws, as TOC entries: one per subfolder of the page's folder, titled from
 * its `meta.json` and anchored at the folder name, in `meta.json` order.
 *
 * @remarks
 * Only a folder's own `index.mdx` lists the folder; on any other page the tag draws nothing, so it adds no entry.
 *
 * @since 0.0.0
 */
export function sectionIndexToc(file: string): Array<TocEntry> {
  if (path.basename(file) !== "index.mdx") {
    return [];
  }

  const folder = path.dirname(file);
  const meta = readMeta(folder);

  return (meta?.pages ?? []).flatMap((name): Array<TocEntry> => {
    const title = readMeta(path.join(folder, name))?.title;

    return title === undefined ? [] : [{ depth: 2, id: name, title }];
  });
}

function readMeta(folder: string): z.infer<typeof folderMetaSchema> | undefined {
  const file = path.join(folder, "meta.json");

  return existsSync(file) ? folderMetaSchema.parse(JSON.parse(readFileSync(file, "utf8"))) : undefined;
}

declare module "vfile" {
  interface DataMap {
    toc: Array<TocEntry>;
  }
}
