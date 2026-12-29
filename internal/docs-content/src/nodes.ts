/** The pieces a page's Markdown is written with, for docs-content and for a site that says what its own tags draw. */

import type { Code, Heading, InlineCode, Link, List, Paragraph, PhrasingContent, Strong, Text } from "mdast";

/**
 * A run of plain text.
 *
 * @since 0.0.4
 */
export function text(value: string): Text {
  return { type: "text", value };
}

/**
 * Text in bold.
 *
 * @since 0.0.4
 */
export function strong(value: string): Strong {
  return { children: [text(value)], type: "strong" };
}

/**
 * Code inside a line.
 *
 * @since 0.0.4
 */
export function inlineCodeOf(value: string): InlineCode {
  return { type: "inlineCode", value };
}

/**
 * Text with each `backtick` span as code, the way a page shows the description of a `Feature`.
 *
 * @since 0.0.4
 */
export function textWithCode(value: string): Array<PhrasingContent> {
  return value
    .split("`")
    .flatMap((part, index): Array<PhrasingContent> =>
      part === "" ? [] : [index % 2 === 1 ? inlineCodeOf(part) : text(part)],
    );
}

/**
 * A link around what it names.
 *
 * @since 0.0.4
 */
export function link(url: string, children: Array<PhrasingContent>): Link {
  return { children, type: "link", url };
}

/**
 * A paragraph.
 *
 * @since 0.0.4
 */
export function paragraph(children: Array<PhrasingContent>): Paragraph {
  return { children, type: "paragraph" };
}

/**
 * A heading under the title of the page.
 *
 * @since 0.0.4
 */
export function heading(depth: 2 | 3, value: string): Heading {
  return { children: [text(value)], depth, type: "heading" };
}

/**
 * A block of code, with what stands beside its language on the line that opens it.
 *
 * @since 0.0.4
 */
export function codeBlock(lang: string, value: string, meta: string | null = null): Code {
  return { lang, meta, type: "code", value };
}

function listOf(items: ReadonlyArray<Array<PhrasingContent>>, ordered: boolean): List {
  return {
    children: items.map((children) => ({ children: [paragraph(children)], type: "listItem" })),
    ordered,
    spread: false,
    type: "list",
  };
}

/**
 * A bullet list with one line per item.
 *
 * @since 0.0.4
 */
export function bulletList(items: ReadonlyArray<Array<PhrasingContent>>): List {
  return listOf(items, false);
}

/**
 * A numbered list with one line per item.
 *
 * @since 0.0.4
 */
export function orderedList(items: ReadonlyArray<Array<PhrasingContent>>): List {
  return listOf(items, true);
}
