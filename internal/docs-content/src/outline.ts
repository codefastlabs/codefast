/** The outline of a page, its headings, tags and code in order, by which a translation is held to its English page. */

import { existsSync } from "node:fs";

import type { Code, Heading, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { readFrontmatter } from "#frontmatter";
import { collectHeadings, headingId, setHeadingId } from "#headings";
import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";
import { literalProps } from "#literal-props";
import { parsePage } from "#parse-page";
import { isTagName, vocabulary } from "#vocabulary";

interface OutlineEntry {
  readonly node: Code | Heading | MdxJsxFlowElement;
  /** What the entry is, without its words, so it reads the same in every language. */
  readonly what: string;
}

/** A tag as the page writes it, with the names alone of the props that hold words. */
function tagText(element: MdxJsxFlowElement): string {
  const words: ReadonlyArray<string> = isTagName(element.name) ? (vocabulary[element.name].words ?? []) : [];
  const props = Object.entries(literalProps(element))
    .toSorted(([left], [right]) => (left < right ? -1 : 1))
    .map(([name, value]) => (words.includes(name) ? name : `${name}=${JSON.stringify(value)}`));

  return `<${[element.name, ...props].join(" ")}>`;
}

function outlineOf(tree: Root): Array<OutlineEntry> {
  const entries: Array<OutlineEntry> = [];

  visit(tree, (node: Root | RootContent) => {
    if (node.type === "heading") {
      entries.push({ node, what: `a level ${String(node.depth)} heading` });
    } else if (node.type === "mdxJsxFlowElement") {
      entries.push({ node, what: tagText(node) });
    } else if (node.type === "code") {
      entries.push({ node, what: "a code block" });
    }
  });

  return entries;
}

function isSameCode(left: OutlineEntry["node"], right: OutlineEntry["node"]): boolean {
  return left.type !== "code" || (right.type === "code" && left.lang === right.lang && left.value === right.value);
}

/**
 * The first place where a translation leaves the outline of its English page.
 *
 * @since 0.0.4
 */
export interface OutlineFault {
  readonly message: string;
  /** What is not as the English page has it; the last thing on a page that ends before its English one. */
  readonly node: Root | RootContent;
}

/**
 * Compares a page with the English page it translates, entry by entry: the same headings, at the same levels, the same
 * tags, with the same props but for their words, and the same code. Each heading takes the id of its English one, so a
 * link to a section opens it in every language.
 *
 * @param tree - The translated page, whose headings get their ids up to the first fault.
 * @param file - Absolute path of the translated page.
 * @param places - Where the site's pages are.
 * @returns The first fault; `undefined` for a page with the outline of its English page, or with no English page.
 *
 * @since 0.0.4
 */
export function pairPage(tree: Root, file: string, places: DocsPlaces): OutlineFault | undefined {
  const { source } = pagePlace(file, places);

  if (source === undefined || !existsSync(source)) {
    return undefined;
  }

  const { tree: sourceTree } = parsePage(source, pagePlace(source, places).facts);

  const entries = outlineOf(tree);
  // Read before the headings get their ids, which a tag takes as a prop.
  const expected = outlineOf(sourceTree);

  collectHeadings(sourceTree, { file: source, places });

  for (const [index, { node, what }] of entries.entries()) {
    const match = expected[index];

    if (match === undefined) {
      return { message: `The English page ends before ${what}`, node };
    }

    if (match.what !== what) {
      return { message: `The English page has ${match.what} here, not ${what}`, node };
    }

    if (!isSameCode(node, match.node)) {
      return { message: "This code is not the English page's; code stays the same in every language", node };
    }

    const id = headingId(match.node);

    if (id !== undefined) {
      setHeadingId(node, id);
    }
  }

  const missing = expected[entries.length];

  return missing === undefined
    ? undefined
    : { message: `The English page goes on after this with ${missing.what}`, node: tree.children.at(-1) ?? tree };
}

/**
 * Options for {@link remarkOutline}.
 *
 * @since 0.0.4
 */
export interface OutlineOptions extends DocsPlaces {
  /** Called with the English page of each translation, so a dev server can recompile both when it changes. */
  readonly onDependency?: ((sourceFile: string, pageFile: string) => void) | undefined;
}

/**
 * Creates the remark plugin that fails a translation at the first heading, tag or code that is not as its English page
 * has it; an English page passes untouched.
 *
 * @remarks
 * Runs right after the guard, so it compares what the two authors wrote, before any plugin adds to a tag.
 *
 * @since 0.0.4
 */
export function remarkOutline({ onDependency, ...places }: OutlineOptions) {
  return (tree: Root, file: VFile): void => {
    const { source } = pagePlace(file.path, places);

    if (source === undefined) {
      return;
    }

    onDependency?.(source, file.path);

    if (readFrontmatter(tree, file).apis !== undefined) {
      file.fail("A translation takes its `apis` from the English page", tree.children[0], "docs-outline:apis");
    }

    const fault = pairPage(tree, file.path, places);

    if (fault !== undefined) {
      file.fail(fault.message, fault.node, "docs-outline:fault");
    }
  };
}
