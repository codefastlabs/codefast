import GithubSlugger from "github-slugger";
import type { Heading, Root } from "mdast";
// Loads the `hProperties` field mdast-util-to-hast adds to mdast node data.
import type {} from "mdast-util-to-hast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

/**
 * One entry of a page's table of contents.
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
 */
export function remarkHeadingIds() {
  return (tree: Root, file: VFile): void => {
    file.data.toc = collectHeadings(tree);
  };
}

/**
 * Assigns heading ids in place and returns the TOC entries, for callers outside a unified pipeline.
 */
export function collectHeadings(tree: Root): Array<TocEntry> {
  const slugger = new GithubSlugger();
  const toc: Array<TocEntry> = [];

  visit(tree, "heading", (heading: Heading) => {
    const title = mdastToString(heading);
    const id = slugger.slug(title);

    heading.data = { ...heading.data, hProperties: { ...heading.data?.hProperties, id } };

    if (heading.depth === 2 || heading.depth === 3) {
      toc.push({ depth: heading.depth, id, title });
    }
  });

  return toc;
}

declare module "vfile" {
  interface DataMap {
    toc: Array<TocEntry>;
  }
}
