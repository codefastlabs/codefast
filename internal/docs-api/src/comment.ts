/** Parses `/** … *\/` comments with TSDoc into the blocks an API page shows. */

import {
  DocCodeSpan,
  DocErrorText,
  DocEscapedText,
  DocFencedCode,
  DocLinkTag,
  DocParagraph,
  DocPlainText,
  DocSoftBreak,
  StandardTags,
  TSDocConfiguration,
  TSDocParser,
  TSDocTagDefinition,
  TSDocTagSyntaxKind,
} from "@microsoft/tsdoc";
import type { DocBlock, DocNode, DocSection } from "@microsoft/tsdoc";

import type { ApiBlock, ApiComment, ApiInline } from "#model";

const SINCE_TAG = new TSDocTagDefinition({ syntaxKind: TSDocTagSyntaxKind.BlockTag, tagName: "@since" });

function createParser(): TSDocParser {
  const configuration = new TSDocConfiguration();

  configuration.addTagDefinition(SINCE_TAG);
  configuration.setSupportForTag(SINCE_TAG, true);

  return new TSDocParser(configuration);
}

const parser = createParser();

/**
 * A comment with nothing in it, for a declaration that has none.
 *
 * @since 0.0.0
 */
export const EMPTY_COMMENT: ApiComment = { examples: [], params: [], see: [], summary: [], throws: [] };

/**
 * Finds the last `/** … *\/` comment in the trivia before a declaration.
 *
 * @param leadingTrivia - The text between the previous token and the declaration.
 *
 * @since 0.0.0
 */
export function lastDocComment(leadingTrivia: string): string | undefined {
  const start = leadingTrivia.lastIndexOf("/**");

  if (start === -1) {
    return undefined;
  }

  const end = leadingTrivia.indexOf("*/", start);

  return end === -1 ? undefined : leadingTrivia.slice(start, end + 2);
}

/**
 * Parses one documentation comment, including its `/**` and `*\/` delimiters.
 *
 * @since 0.0.0
 */
export function parseComment(text: string | undefined): ApiComment {
  if (text === undefined) {
    return EMPTY_COMMENT;
  }

  const { docComment } = parser.parseString(text);
  const since = docComment.customBlocks.find((block) => block.blockTag.tagNameWithUpperCase === "@SINCE");
  const blocksTagged = (tag: TSDocTagDefinition) =>
    docComment.customBlocks
      .filter((block) => block.blockTag.tagNameWithUpperCase === tag.tagNameWithUpperCase)
      .map((block) => toBlocks(block.content));

  return {
    deprecated: optionalBlocks(docComment.deprecatedBlock),
    examples: blocksTagged(StandardTags.example),
    params: docComment.params.blocks.map((block) => ({ content: toBlocks(block.content), name: block.parameterName })),
    remarks: optionalBlocks(docComment.remarksBlock),
    returns: optionalBlocks(docComment.returnsBlock),
    see: docComment.seeBlocks.map((block) => toBlocks(block.content)),
    since: since === undefined ? undefined : plainText(toBlocks(since.content)) || undefined,
    summary: toBlocks(docComment.summarySection),
    throws: blocksTagged(StandardTags.throws),
  };
}

/**
 * The text of blocks with markup dropped, for a description that is shown as a plain string.
 *
 * @since 0.0.0
 */
export function plainText(blocks: ReadonlyArray<ApiBlock>): string {
  return blocks
    .map((block) => (block.kind === "code" ? block.code : block.content.map((inline) => inline.text).join("")))
    .join("\n\n")
    .trim();
}

function optionalBlocks(block: DocBlock | undefined): ReadonlyArray<ApiBlock> | undefined {
  return block === undefined ? undefined : toBlocks(block.content);
}

function toBlocks(section: DocSection): ReadonlyArray<ApiBlock> {
  const blocks: Array<ApiBlock> = [];

  for (const node of section.nodes) {
    if (node instanceof DocParagraph) {
      const content = trimInlines(mergeText(node.nodes.flatMap(toInlines)));

      if (content.length > 0) {
        blocks.push({ content, kind: "paragraph" });
      }
    } else if (node instanceof DocFencedCode) {
      blocks.push({ code: node.code.replace(/\n$/, ""), kind: "code", language: node.language || "ts" });
    }
  }

  return blocks;
}

function toInlines(node: DocNode): ReadonlyArray<ApiInline> {
  if (node instanceof DocPlainText) {
    return [{ kind: "text", text: node.text }];
  }

  if (node instanceof DocSoftBreak) {
    return [{ kind: "text", text: " " }];
  }

  if (node instanceof DocEscapedText) {
    return [{ kind: "text", text: node.decodedText }];
  }

  if (node instanceof DocErrorText) {
    return [{ kind: "text", text: node.text }];
  }

  if (node instanceof DocCodeSpan) {
    return [{ kind: "code", text: node.code }];
  }

  if (node instanceof DocLinkTag) {
    const target =
      node.urlDestination ??
      node.codeDestination?.memberReferences
        .map((reference) => reference.memberIdentifier?.identifier ?? "")
        .filter(Boolean)
        .join(".") ??
      "";

    return [{ kind: "link", target, text: node.linkText?.trim() || target }];
  }

  return [];
}

function mergeText(inlines: ReadonlyArray<ApiInline>): Array<ApiInline> {
  const merged: Array<ApiInline> = [];

  for (const inline of inlines) {
    const previous = merged.at(-1);

    if (inline.kind === "text" && previous?.kind === "text") {
      merged[merged.length - 1] = { kind: "text", text: `${previous.text}${inline.text}`.replace(/ {2,}/g, " ") };
    } else {
      merged.push(inline);
    }
  }

  return merged;
}

function trimInlines(inlines: Array<ApiInline>): ReadonlyArray<ApiInline> {
  const first = inlines[0];
  const last = inlines.at(-1);

  if (first?.kind === "text") {
    inlines[0] = { kind: "text", text: first.text.trimStart() };
  }

  if (last?.kind === "text") {
    inlines[inlines.length - 1] = { kind: "text", text: (inlines.at(-1)?.text ?? "").trimEnd() };
  }

  return inlines.filter((inline) => inline.kind !== "text" || inline.text.length > 0);
}
