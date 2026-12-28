/** Parses `/** … *\/` comments with TSDoc into the blocks an API page shows. */

import {
  DocCodeSpan,
  DocEscapedText,
  DocExcerpt,
  DocFencedCode,
  DocInlineTag,
  DocLinkTag,
  DocParagraph,
  DocSoftBreak,
  StandardTags,
  TSDocConfiguration,
  TSDocParser,
  TSDocTagDefinition,
  TSDocTagSyntaxKind,
} from "@microsoft/tsdoc";
import type { DocBlock, DocNode, DocParamBlock, DocSection } from "@microsoft/tsdoc";
import type { Node } from "typescript/ast";

import type { ApiBlock, ApiComment, ApiInline, ApiNamed } from "#model";

const SINCE_TAG = new TSDocTagDefinition({ syntaxKind: TSDocTagSyntaxKind.BlockTag, tagName: "@since" });

/** JSDoc's name for `@defaultValue`, which the libraries a component wraps use as often. */
const DEFAULT_TAG = new TSDocTagDefinition({ syntaxKind: TSDocTagSyntaxKind.BlockTag, tagName: "@default" });

function createParser(): TSDocParser {
  const configuration = new TSDocConfiguration();

  configuration.addTagDefinitions([SINCE_TAG, DEFAULT_TAG]);
  configuration.setSupportForTags([SINCE_TAG, DEFAULT_TAG], true);

  return new TSDocParser(configuration);
}

const parser = createParser();

/**
 * A comment with nothing in it, for a declaration that has none.
 *
 * @since 0.0.0
 */
export const EMPTY_COMMENT: ApiComment = { examples: [], params: [], see: [], summary: [], throws: [], typeParams: [] };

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
 * The documentation comment above a declaration, if it has one.
 *
 * @since 0.0.0
 */
export function leadingDocComment(node: Node): string | undefined {
  const file = node.getSourceFile();

  return lastDocComment(file.text.slice(node.pos, node.getStart(file)));
}

/**
 * Whether a doc comment stays in the text of a declaration, by its own text.
 *
 * @since 0.0.0
 */
export type KeepsComment = (comment: string) => boolean;

/**
 * Removes the doc comments in a declaration, with the lines they sat on.
 *
 * @param text - The declaration's text.
 * @param keeps - Which of them stay; none do when it is left out.
 *
 * @since 0.0.0
 */
export function stripComments(text: string, keeps: KeepsComment = () => false): string {
  const strip = (match: string): string => (keeps(match.trim()) ? match : "");

  return text.replace(/^[ \t]*\/\*\*[\s\S]*?\*\/[ \t]*\r?\n/gm, strip).replace(/\/\*\*[\s\S]*?\*\/\s*/g, strip);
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
  const tagged = (tag: TSDocTagDefinition) =>
    docComment.customBlocks.filter((block) => block.blockTag.tagNameWithUpperCase === tag.tagNameWithUpperCase);
  const textTagged = (tag: TSDocTagDefinition) =>
    plainText(
      tagged(tag)
        .slice(0, 1)
        .flatMap((block) => toBlocks(block.content)),
    ) || undefined;

  return {
    defaultValue: textTagged(StandardTags.defaultValue) ?? textTagged(DEFAULT_TAG),
    deprecated: optionalBlocks(docComment.deprecatedBlock),
    examples: tagged(StandardTags.example).map(toExample),
    params: docComment.params.blocks.map(toParam),
    remarks: optionalBlocks(docComment.remarksBlock),
    returns: optionalBlocks(docComment.returnsBlock),
    see: docComment.seeBlocks.map((block) => toBlocks(block.content)),
    since: textTagged(SINCE_TAG),
    summary: toBlocks(docComment.summarySection),
    throws: tagged(StandardTags.throws).map(toThrown),
    typeParams: docComment.typeParams.blocks.map(toParam),
  };
}

function toParam(block: DocParamBlock): ApiNamed {
  return { content: toBlocks(block.content), name: block.parameterName };
}

/** TSDoc has no place for the error a `@throws` is about, so its name leads the text: a word, a code span or a link. */
function toThrown(block: DocBlock): ApiNamed {
  const content = toBlocks(block.content);
  const [first, ...rest] = content;
  const [lead, ...inlines] = first?.kind === "paragraph" ? first.content : [];
  const name = lead === undefined ? undefined : /^\w*(?:Error|Exception)(?!\S)/.exec(textOf([lead, ...inlines]))?.[0];

  if (lead === undefined || name === undefined) {
    return { content };
  }

  const prose = toProse([{ kind: "text", text: lead.text.slice(name.length) }, ...inlines]);

  return { content: prose.length === 0 ? rest : [{ content: prose, kind: "paragraph" }, ...rest], name };
}

/** An example without a fence is JSDoc's form of one, which is all code. */
function toExample(block: DocBlock): ReadonlyArray<ApiBlock> {
  const blocks = toBlocks(block.content);

  return blocks.some(({ kind }) => kind === "code")
    ? blocks
    : [{ code: sourceOf(block.content).trim(), kind: "code", language: "tsx" }];
}

/**
 * Whether a documentation comment carries `@internal`.
 *
 * @since 0.0.0
 */
export function isInternalComment(text: string | undefined): boolean {
  return text !== undefined && parser.parseString(text).docComment.modifierTagSet.isInternal();
}

/**
 * The text of blocks with markup dropped, for a description that is shown as a plain string.
 *
 * @since 0.0.0
 */
export function plainText(blocks: ReadonlyArray<ApiBlock>): string {
  return blocks
    .map((block) => {
      if (block.kind === "code") {
        return block.code;
      }

      return block.kind === "list" ? block.items.map(textOf).join("\n") : textOf(block.content);
    })
    .join("\n\n")
    .trim();
}

function textOf(inlines: ReadonlyArray<ApiInline>): string {
  return inlines.map((inline) => inline.text).join("");
}

function optionalBlocks(block: DocBlock | undefined): ReadonlyArray<ApiBlock> | undefined {
  return block === undefined ? undefined : toBlocks(block.content);
}

function toBlocks(section: DocSection): ReadonlyArray<ApiBlock> {
  const blocks: Array<ApiBlock> = [];

  for (const node of section.nodes) {
    if (node instanceof DocParagraph) {
      addProse(blocks, node);
    } else if (node instanceof DocFencedCode) {
      blocks.push({ code: node.code.replace(/\n$/, ""), kind: "code", language: node.language || "ts" });
    }
  }

  return blocks;
}

/** Starts a list item: TSDoc has no lists, so a comment's Markdown ones arrive as plain lines. */
const LIST_MARKER = /^\s*(?:-|(\d+)\.)\s+/;

/** Adds one TSDoc paragraph: its prose, and each run of `- ` or `1. ` lines in it as a list. */
function addProse(blocks: Array<ApiBlock>, paragraph: DocParagraph): void {
  let run: Array<ApiInline> = [];
  let list: { readonly items: Array<ReadonlyArray<ApiInline>>; readonly ordered: boolean } | undefined;

  const endRun = (): void => {
    const content = toProse(run);

    run = [];

    if (content.length === 0) {
      return;
    }

    if (list === undefined) {
      blocks.push({ content, kind: "paragraph" });
    } else {
      list.items.push(content);
    }
  };

  for (const line of toLines(paragraph)) {
    const [first, ...rest] = line;
    const marker = first?.kind === "text" ? LIST_MARKER.exec(first.text) : null;
    const ordered = marker?.[1] !== undefined;

    // A wrapped sentence may start a line with "2."; an ordered list starts at 1.
    if (first === undefined || marker === null || (ordered && list?.ordered !== true && marker[1] !== "1")) {
      run.push({ kind: "text", text: " " }, ...line);
      continue;
    }

    endRun();

    if (list?.ordered !== ordered) {
      list = { items: [], ordered };
      blocks.push({ ...list, kind: "list" });
    }

    run = [{ kind: "text", text: first.text.slice(marker[0].length) }, ...rest];
  }

  endRun();
}

function toLines(paragraph: DocParagraph): ReadonlyArray<ReadonlyArray<ApiInline>> {
  const lines: Array<Array<ApiInline>> = [[]];

  for (const node of paragraph.nodes) {
    if (node instanceof DocSoftBreak) {
      lines.push([]);
    } else {
      lines.at(-1)?.push(...toInlines(node));
    }
  }

  return lines;
}

function toProse(inlines: ReadonlyArray<ApiInline>): ReadonlyArray<ApiInline> {
  return trimInlines(mergeText(inlines)).flatMap(toMarks);
}

const MARK =
  /\[([^\]]+)\]\((https?:\/\/[^\s()]+)\)|\*\*([^*]+)\*\*|(?<![*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])|(https?:\/\/[^\s<>()]*[^\s<>().,;:])/;

/** Splits text at the Markdown TSDoc leaves in it: `[a link](https://…)`, `**strong**`, `*emphasis*` and bare URLs. */
function toMarks(inline: ApiInline): ReadonlyArray<ApiInline> {
  if (inline.kind !== "text") {
    return [inline];
  }

  const inlines: Array<ApiInline> = [];
  let rest = inline.text;

  for (let match = MARK.exec(rest); match !== null; match = MARK.exec(rest)) {
    const [whole, label, target, strong, emphasis, url = ""] = match;

    inlines.push({ kind: "text", text: rest.slice(0, match.index) });

    if (label !== undefined && target !== undefined) {
      inlines.push({ kind: "link", target, text: label });
    } else if (strong !== undefined) {
      inlines.push({ kind: "strong", text: strong });
    } else if (emphasis === undefined) {
      inlines.push({ kind: "link", target: url, text: url });
    } else {
      inlines.push({ kind: "emphasis", text: emphasis });
    }

    rest = rest.slice(match.index + whole.length);
  }

  inlines.push({ kind: "text", text: rest });

  return inlines.filter((part) => part.text !== "");
}

/** JSDoc's form of a link, which has no `|` between the target and the text. */
const JSDOC_LINK = /^(\S+)\s+(\S[\s\S]*)$/;

function toInlines(node: DocNode): ReadonlyArray<ApiInline> {
  if (node instanceof DocEscapedText) {
    return [{ kind: "text", text: node.decodedText }];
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

  const [, target, text] =
    node instanceof DocInlineTag && node.tagNameWithUpperCase === "@LINK"
      ? (JSDOC_LINK.exec(node.tagContent) ?? [])
      : [];

  // Anything else is shown as it is written, such as an HTML tag or a tag no parser knows, so that no word is lost.
  return target === undefined || text === undefined
    ? [{ kind: "text", text: sourceOf(node) }]
    : [{ kind: "link", target, text: text.replaceAll(/\s+/g, " ").trim() }];
}

function sourceOf(node: DocNode): string {
  return node instanceof DocExcerpt ? node.content.toString() : node.getChildNodes().map(sourceOf).join("");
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
