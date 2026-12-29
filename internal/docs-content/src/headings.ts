import path from "node:path";

import GithubSlugger from "github-slugger";
import type { Code, Heading, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
// Loads the `hProperties` field mdast-util-to-hast adds to mdast node data.
import type {} from "mdast-util-to-hast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { readFolderMeta, readFolderWords } from "#folder-meta";
import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";
import { stringProp } from "#literal-props";
import type { TocEntry } from "#manifest";

/**
 * Gives every heading the id GitHub would, unless a translation has taken its English page's, and records the `##` and
 * `###` headings as the page's TOC.
 *
 * @remarks
 * One slugger per page, so `#anchor` links resolve the same on the site and on GitHub.
 *
 * @since 0.0.1
 */
export function remarkHeadingIds(places: DocsPlaces) {
  return (tree: Root, file: VFile): void => {
    file.data.toc = collectHeadings(tree, { file: file.path, places });
  };
}

/** Whether a tag draws its `title` as a heading that a link can lead to. */
function isTitledTag(node: MdxJsxFlowElement): boolean {
  return node.name === "Section";
}

/**
 * The id a heading, or a tag that draws one, was given; `undefined` before {@link collectHeadings}, and for anything
 * else.
 *
 * @since 0.0.4
 */
export function headingId(node: Code | Heading | MdxJsxFlowElement): string | undefined {
  if (node.type === "mdxJsxFlowElement") {
    return isTitledTag(node) ? stringProp(node, "id") : undefined;
  }

  const id = node.data?.hProperties?.["id"];

  return typeof id === "string" ? id : undefined;
}

/**
 * Gives a heading, or a tag that draws one, its id.
 *
 * @since 0.0.4
 */
export function setHeadingId(node: Code | Heading | MdxJsxFlowElement, id: string): void {
  if (node.type === "mdxJsxFlowElement") {
    node.attributes.push({ name: "id", type: "mdxJsxAttribute", value: id });
  } else {
    node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id } };
  }
}

/**
 * Assigns heading ids in place and returns the TOC entries, for callers outside a unified pipeline.
 *
 * @param tree - The page's mdast, whose headings get their ids; one that has its id keeps it.
 * @param page - The page's `.mdx` path and where the site's pages are, by which a `<SectionIndex />` adds one entry per
 *   group it draws; a tree of no site does without.
 *
 * @since 0.0.1
 */
export function collectHeadings(
  tree: Root,
  page?: { readonly file: string; readonly places: DocsPlaces },
): Array<TocEntry> {
  const slugger = new GithubSlugger();
  const toc: Array<TocEntry> = [];

  const idOf = (node: Heading | MdxJsxFlowElement, title: string): string => {
    const given = headingId(node);

    if (given !== undefined) {
      return given;
    }

    const id = slugger.slug(title);

    setHeadingId(node, id);

    return id;
  };

  visit(tree, (node: Root | RootContent) => {
    if (node.type === "heading") {
      const title = mdastToString(node);
      const id = idOf(node, title);

      if (node.depth === 2 || node.depth === 3) {
        toc.push({ depth: node.depth, id, title });
      }
    } else if (node.type === "mdxJsxFlowElement" && isTitledTag(node)) {
      idOf(node, stringProp(node, "title") ?? "");
    } else if (node.type === "mdxJsxFlowElement" && node.name === "SectionIndex" && page !== undefined) {
      toc.push(...sectionIndexToc(page.file, page.places));
    }
  });

  return toc;
}

/**
 * The groups a `<SectionIndex />` on `file` draws, as TOC entries: one per subfolder of the page's folder, titled from
 * its `meta.json` and anchored at the folder name, in the order of the English folder's `meta.json`.
 *
 * @remarks
 * Only a folder's own `index.mdx` lists the folder; on any other page the tag draws nothing, so it adds no entry.
 */
function sectionIndexToc(file: string, places: DocsPlaces): Array<TocEntry> {
  if (path.basename(file) !== "index.mdx") {
    return [];
  }

  const folder = path.dirname(file);
  const { source } = pagePlace(file, places);
  const names = readFolderMeta(source === undefined ? folder : path.dirname(source))?.pages ?? [];
  const readTitle = source === undefined ? readFolderMeta : readFolderWords;

  return names.flatMap((name): Array<TocEntry> => {
    const title = readTitle(path.join(folder, name))?.title;

    return title === undefined ? [] : [{ depth: 2, id: name, title }];
  });
}

declare module "vfile" {
  interface DataMap {
    toc: Array<TocEntry>;
  }
}
