/** Parses an authored page, for every part of the pipeline that reads its tree rather than compiling it. */

import { readFileSync } from "node:fs";

import type { Root } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import type { PluggableList } from "unified";
import { unified } from "unified";
import { VFile } from "vfile";

import { applyFacts } from "#facts";
import { readFrontmatter } from "#frontmatter";
import type { Frontmatter } from "#frontmatter";
import type { PagePlace } from "#language";

/**
 * What a page's syntax has beyond Markdown and tags: frontmatter and GFM. The compile starts from the same list.
 *
 * @since 0.0.1
 */
export const PAGE_SYNTAX: PluggableList = [remarkFrontmatter, remarkGfm];

/**
 * A page as its author wrote it, with its facts filled in.
 *
 * @since 0.0.1
 */
export interface ParsedPage {
  readonly frontmatter: Frontmatter;
  readonly tree: Root;
}

/**
 * Parses a page's source, and does nothing else to it.
 *
 * @since 0.0.1
 */
export function parseSource(source: VFile): Root {
  return unified().use(remarkParse).use(remarkMdx).use(PAGE_SYNTAX).parse(source);
}

/**
 * Reads the page in `file`, failing with the position of a fact the site lacks or of invalid frontmatter.
 *
 * @param file - Absolute path of the page.
 * @param place - The language the page is written in, and the facts it may name in it.
 *
 * @since 0.0.1
 */
export function parsePage(file: string, { facts, language }: Pick<PagePlace, "facts" | "language">): ParsedPage {
  const source = new VFile({ path: file, value: readFileSync(file, "utf8") });
  const tree = parseSource(source);

  applyFacts(tree, source, facts, language);

  return { frontmatter: readFrontmatter(tree, source), tree };
}
