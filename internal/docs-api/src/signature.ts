/** Prints a declaration as its author would write it, for a page to show. */

import type { BindingElement, Node, NodeArray, ParameterDeclaration } from "typescript/ast";
import {
  isClassDeclaration,
  isFunctionDeclaration,
  isIndexSignatureDeclaration,
  isInterfaceDeclaration,
  isObjectBindingPattern,
  isPropertyDeclaration,
  isPropertySignatureDeclaration,
  isSignatureDeclaration,
  isTypeAliasDeclaration,
  isTypeLiteralNode,
} from "typescript/ast/is";

import { leadingDocComment, stripComments } from "#comment";
import type { KeepsComment } from "#comment";

/** The longest line a code panel shows whole in the column of an article. */
const LINE_LENGTH = 80;

/** One level of indentation, half of what the compiler writes. */
const INDENT = "  ";

/** What a line of a comment starts with when it does not go on from the line above it: nothing, a tag or a marker. */
const LINE_START = /^(?:$|@|- |\d+\. )/;

/** How a declaration stands in its file: how far in its first line is, and how much further in each level goes. */
interface Margin {
  readonly level: number;
  readonly outer: number;
}

/** What a declaration takes, and what stands between it and its brackets when all of it is on one line. */
interface Taken {
  readonly gap: "" | " ";
  /** Its parameters, or the names of the only one, which it takes apart in place. */
  readonly list: NodeArray<BindingElement> | NodeArray<ParameterDeclaration>;
}

/**
 * A declaration, without the members a class keeps to itself. A signature in it that is too long for one line has a
 * parameter a line, and so has one with several parameters of which one spans lines itself.
 *
 * @param node - The declaration.
 * @param keeps - Which doc comments stay, the one above the declaration among them; none do when it is left out.
 * @param width - The longest line it may have.
 *
 * @since 0.0.0
 */
export function printDeclaration(node: Node, keeps: KeepsComment = () => false, width: number = LINE_LENGTH): string {
  const print = stretchPrinter(node, keeps, width);
  const start = startOf(node, keeps);
  const taken = takenBy(node);

  if (taken === undefined) {
    return print(start, node.end);
  }

  const { gap, list } = taken;
  const head = print(start, list.pos);
  const printed = list.map((item) => print(startOf(item, keeps), item.end));
  const tail = print(skipSpace(node.getSourceFile().text, list.end), node.end);
  const inOne = `${gap}${printed.join(", ")}${gap}`;
  const lines = `${head.split("\n").at(-1)}${inOne}${tail.split("\n", 1)[0]}`.split("\n");
  const fits =
    lines.every(({ length }) => length <= width) &&
    (printed.length === 1 || !printed.some((item) => item.includes("\n")));

  // The table of a component's props lists the names it takes them apart into.
  if (fits || (gap === " " && isComponent(node))) {
    return `${head}${inOne}${tail}`;
  }

  // What takes the rest has no comma after it.
  const last = list.at(-1)?.dotDotDotToken === undefined ? "," : "";

  return `${head}\n${printed.map((item) => indentLines(item)).join(",\n")}${last}\n${tail}`;
}

/**
 * A member as it stands in the body of a type, one level in.
 *
 * @since 0.0.0
 */
export function printMember(member: Node, keeps: KeepsComment): string {
  return indentLines(printDeclaration(member, keeps, LINE_LENGTH - INDENT.length));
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
  const { text } = node.getSourceFile();

  return printText(text.slice(startOf(node), members.pos - "{".length), marginOf(node)).trimEnd();
}

/**
 * Whether a class keeps a member to itself.
 *
 * @since 0.0.0
 */
export function isHidden(member: Node): boolean {
  return /^(?:#|(?:private|protected)\b)/.test(member.getText(member.getSourceFile()));
}

/**
 * Text one level further in.
 *
 * @since 0.0.0
 */
export function indentLines(text: string, by: string = INDENT): string {
  return text.replaceAll(/^/gm, by);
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

/** The parameters of a declaration, or of the function type it names, when it has any. */
function takenBy(node: Node): Taken | undefined {
  const signature =
    isPropertySignatureDeclaration(node) || isPropertyDeclaration(node) || isTypeAliasDeclaration(node)
      ? node.type
      : node;

  if (signature === undefined || !isSignatureDeclaration(signature) || isIndexSignatureDeclaration(signature)) {
    return undefined;
  }

  const [first, second] = signature.parameters;

  if (first === undefined) {
    return undefined;
  }

  return second === undefined && isObjectBindingPattern(first.name) && first.name.elements.length > 0
    ? { gap: " ", list: first.name.elements }
    : { gap: "", list: signature.parameters };
}

/** Whether a function is a component, which React tells by the capital its name starts with. */
function isComponent(node: Node): boolean {
  return isFunctionDeclaration(node) && /^[A-Z]/.test(node.name?.text ?? "");
}

/** The bodies in a declaration that span lines, outermost ones only. */
function bodiesIn(node: Node): ReadonlyArray<NodeArray<Node>> {
  if (isInterfaceDeclaration(node) || isClassDeclaration(node) || isTypeLiteralNode(node)) {
    const { members } = node;

    return node.getSourceFile().text.slice(members.pos, members.end).includes("\n") ? [members] : [];
  }

  const bodies: Array<NodeArray<Node>> = [];

  node.forEachChild((child) => {
    bodies.push(...bodiesIn(child));
  });

  return bodies;
}

/** Prints a stretch of a declaration at a time, each member in it as a declaration of its own. */
function stretchPrinter(node: Node, keeps: KeepsComment, width: number): (start: number, end: number) => string {
  const { text } = node.getSourceFile();
  const bodies = bodiesIn(node);
  const margin = marginOf(node);

  return (start, end) => {
    let printed = "";
    let position = start;

    for (const members of bodies.filter((body) => body.pos >= start && body.end <= end)) {
      printed += printText(text.slice(position, members.pos), margin, keeps);

      const outer = " ".repeat(printed.slice(printed.lastIndexOf("\n") + 1).search(/\S/));
      const inner = `${outer}${INDENT}`;
      const lines = members
        .filter((member) => !isHidden(member))
        .map((member) => `\n${indentLines(printDeclaration(member, keeps, width - inner.length), inner)}`);

      printed += lines.length === 0 ? "" : `${lines.join("")}\n${outer}`;
      position = skipSpace(text, members.end);
    }

    return `${printed}${printText(text.slice(position, end), margin, keeps)}`;
  };
}

/** Where the text of a declaration starts: at the comment above it when that stays, else after its `export`. */
function startOf(node: Node, keeps: KeepsComment = () => false): number {
  const file = node.getSourceFile();
  const start = node.getStart(file);
  const comment = leadingDocComment(node);

  return comment !== undefined && keeps(comment)
    ? file.text.lastIndexOf(comment, start)
    : start + (file.text.slice(start).match(/^export\s+/)?.[0].length ?? 0);
}

function marginOf(node: Node): Margin {
  const file = node.getSourceFile();
  const start = node.getStart(file);
  const outer = file.text.slice(file.text.lastIndexOf("\n", start - 1) + 1).search(/\S/);
  const depths = file.text.slice(start, node.end).split("\n").slice(1).map(depthOf);

  return { level: Math.min(...depths.map((depth) => depth - outer).filter((depth) => depth > 0)), outer };
}

/** How far in a line starts. The lines of a comment start one space further in than its first. */
function depthOf(line: string): number {
  const depth = line.search(/\S/);

  return line.startsWith("*", depth) ? depth - 1 : depth;
}

/** Text of a declaration, its lines as many levels in as they are in the file, however deep the file indents one. */
function printText(text: string, { level, outer }: Margin, keeps?: KeepsComment): string {
  const [first, ...rest] = stripComments(text, keeps).split("\n");
  const lines = rest.map((line) => {
    const content = line.trimStart();
    const depth = Math.max(0, depthOf(line) - outer) / level;

    return `${INDENT.repeat(depth)}${content.startsWith("*") ? " " : ""}${content}`;
  });

  return [first, ...lines].join("\n");
}

function skipSpace(text: string, position: number): number {
  return position + text.slice(position).search(/\S/);
}
