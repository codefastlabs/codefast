/** Prints a declaration as its author would write it, for a page to show. */

import type { Node, NodeArray, ParameterDeclaration, SourceFile } from "typescript/ast";
import { isIndexSignatureDeclaration, isObjectBindingPattern, isSignatureDeclaration } from "typescript/ast/is";

import { leadingDocComment, stripComments } from "#comment";
import type { KeepsComment } from "#comment";

/** The longest line a code panel shows whole in the column of an article. */
const LINE_LENGTH = 80;

/** One level of indentation, half of what the compiler writes. */
const INDENT = "  ";

/** What a line of a comment starts with when it does not go on from the line above it: nothing, a tag or a marker. */
const LINE_START = /^(?:$|@|- |\d+\. )/;

/**
 * A declaration: with a parameter a line, when it is too long for one line or one of several parameters spans lines
 * itself.
 *
 * @param node - The declaration.
 * @param keeps - Which doc comments stay, the one above the declaration among them; none do when it is left out.
 *
 * @since 0.0.0
 */
export function printDeclaration(node: Node, keeps: KeepsComment = () => false): string {
  const file = node.getSourceFile();
  const start = startOf(node, keeps);

  if (!isSignatureDeclaration(node) || isIndexSignatureDeclaration(node) || node.parameters.length === 0) {
    return printText(file, start, node.end, keeps);
  }

  const { parameters } = node;
  const head = printText(file, start, parameters.pos, keeps);
  const printed = parameters.map((parameter) => printText(file, startOf(parameter, keeps), parameter.end, keeps));
  const tail = printText(file, skipSpace(file.text, parameters.end), node.end, keeps);
  const whole = `${head}${printed.join(", ")}${tail}`;

  if (isProps(parameters) || fits(whole, printed)) {
    return whole;
  }

  // A rest parameter takes no comma after it.
  const last = parameters.at(-1)?.dotDotDotToken === undefined ? "," : "";

  return `${head}\n${printed.map(indentLines).join(",\n")}${last}\n${tail}`;
}

/**
 * What a declaration says before its body, such as `interface Box<Value> extends Named`.
 *
 * @param node - The declaration.
 * @param members - The members its body holds.
 *
 * @since 0.0.0
 */
export function printHead(node: Node, members: NodeArray<Node>): string {
  const file = node.getSourceFile();

  return printText(file, node.getStart(file), members.pos - "{".length).trimEnd();
}

/**
 * Text one level further in.
 *
 * @since 0.0.0
 */
export function indentLines(text: string): string {
  return text.replaceAll(/^/gm, INDENT);
}

/**
 * Fills the lines of the doc comments in a declaration, so that reading one needs no scrolling.
 *
 * @since 0.0.0
 */
export function fillComments(declaration: string): string {
  return declaration.replaceAll(/^( *)\/\*\*([^]*?)\*\/$/gm, (comment, indent: string, content: string) => {
    // The lines of an example are code.
    if (content.includes("```")) {
      return comment;
    }

    const paragraphs: Array<string> = [];

    for (const line of content
      .replaceAll(/^\s*\* ?/gm, "")
      .trim()
      .split("\n")) {
      if (paragraphs.length === 0 || paragraphs.at(-1) === "" || LINE_START.test(line)) {
        paragraphs.push(line);
      } else {
        paragraphs.push(`${paragraphs.pop() ?? ""} ${line}`);
      }
    }

    const width = LINE_LENGTH - indent.length - " * ".length;
    const lines = paragraphs.flatMap((text) => text.match(new RegExp(`\\S.{0,${width - 1}}(?!\\S)|\\S+`, "g")) ?? "");
    const inOne = `${indent}/** ${lines.join(" ")} */`;

    return lines.length === 1 && inOne.length <= LINE_LENGTH
      ? inOne
      : [`${indent}/**`, ...lines.map((line) => `${indent} * ${line}`.trimEnd()), `${indent} */`].join("\n");
  });
}

/** Whether a component takes its props apart in place, whose names its table of props lists. */
function isProps([first, second]: ReadonlyArray<ParameterDeclaration>): boolean {
  return first !== undefined && second === undefined && isObjectBindingPattern(first.name);
}

function fits(whole: string, parameters: ReadonlyArray<string>): boolean {
  return (
    whole.split("\n").every((line) => line.length <= LINE_LENGTH) &&
    (parameters.length === 1 || !parameters.some((parameter) => parameter.includes("\n")))
  );
}

/** Where a declaration starts: at the comment above it, when that stays. */
function startOf(node: Node, keeps: KeepsComment): number {
  const file = node.getSourceFile();
  const start = node.getStart(file);
  const comment = leadingDocComment(node);

  return comment !== undefined && keeps(comment) ? file.text.lastIndexOf(comment, start) : start;
}

/** A stretch of a file, with its lines indented from the one it starts on, however deep the file indents a level. */
function printText({ text }: SourceFile, start: number, end: number, keeps?: KeepsComment): string {
  const outer = text.slice(text.lastIndexOf("\n", start - 1) + 1).search(/\S/);
  const [first, ...rest] = stripComments(text.slice(start, end), keeps).split("\n");
  const lines = rest.map((line) => {
    const content = line.trimStart();
    // The lines of a comment start one space further in than its first.
    const aside = content.startsWith("*") ? " " : "";

    return { content: `${aside}${content}`, depth: Math.max(0, line.length - content.length - aside.length - outer) };
  });
  const level = Math.min(...lines.map(({ depth }) => depth).filter((depth) => depth > 0));

  return [first, ...lines.map(({ content, depth }) => `${INDENT.repeat(depth / level)}${content}`)].join("\n");
}

function skipSpace(text: string, position: number): number {
  return position + text.slice(position).search(/\S/);
}
