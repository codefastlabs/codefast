/** Finds a component's own handler or `ref` on an element that also takes a caller's, where one replaces the other. */

import { parseSync } from "oxc-parser";

import type { Detection } from "#audit/domain/types";
import { childNodes, componentsOf, firstParameterOf, isFunctionNode } from "#audit/props/domain/component-functions";
import type { OxcNode } from "#core/oxc-node";
import { isOxcNode } from "#core/oxc-node";
import { firstLineOf, lineOfOffset } from "#core/source-position";

/**
 * A spread of a caller's props: its UTF-16 source span and the name it is bound to.
 *
 * @since 0.21.0
 */
export interface PropsSpread {
  readonly start: number;
  readonly end: number;
  readonly name: string;
}

/**
 * A handler or a `ref` that a component sets beside a spread that may hold the caller's.
 *
 * @since 0.21.0
 */
export interface ContestedProp {
  readonly line: number;
  /** The attribute as written up to its first line break. */
  readonly raw: string;
  readonly name: string;
  readonly spread: PropsSpread;
  /** Whether the caller's comes last, so it is the one that stays. */
  readonly keepsCallers: boolean;
}

/** For each name that holds the caller's props, the props a pattern has taken out of it. */
type PropsBindings = Map<string, ReadonlySet<string>>;

/** One component as it is read: the source it stands in, and every prop it reads off the caller's by name. */
interface ComponentScan {
  readonly sourceText: string;
  readonly readNames: Set<string>;
}

const NOTHING_TAKEN: ReadonlySet<string> = new Set();

const HANDLER_OR_REF = /^(?:on[A-Z]\w*|ref)$/;

/** Most files hold no element with both, so a text probe spares them the parse. */
const SPREAD_AND_HANDLER_OR_REF = /^(?=[\s\S]*\{\.\.\.)[\s\S]*\s(?:on[A-Z]\w*|ref)=\{/;

function nameOf(node: unknown): string | undefined {
  return isOxcNode(node) && typeof node.name === "string" ? node.name : undefined;
}

function nodesIn(value: unknown): Array<OxcNode> {
  return Array.isArray(value) ? value.filter(isOxcNode) : [];
}

/** Returns every name a pattern binds. */
function boundNames(pattern: OxcNode): Array<string> {
  switch (pattern.type) {
    case "Identifier":
      return [nameOf(pattern) ?? ""];
    case "AssignmentPattern":
      return isOxcNode(pattern.left) ? boundNames(pattern.left) : [];
    case "RestElement":
      return isOxcNode(pattern.argument) ? boundNames(pattern.argument) : [];
    case "ObjectPattern":
      return nodesIn(pattern.properties).flatMap(({ type, value, argument }) => {
        const bound = type === "RestElement" ? argument : value;
        return isOxcNode(bound) ? boundNames(bound) : [];
      });
    case "ArrayPattern":
      return nodesIn(pattern.elements).flatMap(boundNames);
    default:
      return [];
  }
}

/** Returns the names of the props an object pattern takes out one by one. */
function keysOf(pattern: OxcNode): Array<string> {
  return nodesIn(pattern.properties).flatMap(({ key }) => (isOxcNode(key) ? [nameOf(key) ?? String(key.value)] : []));
}

/** Binds the caller's props to a pattern: whole to a name, or what is left of them to its rest element. */
function bindProps(pattern: OxcNode, taken: ReadonlySet<string>, bindings: PropsBindings): void {
  if (pattern.type === "Identifier") {
    bindings.set(nameOf(pattern) ?? "", taken);
    return;
  }
  const rest = nameOf(nodesIn(pattern.properties).find(({ type }) => type === "RestElement")?.argument);
  if (rest !== undefined) {
    bindings.set(rest, new Set([...taken, ...keysOf(pattern)]));
  }
}

/** Follows a declaration: one that reads the caller's props binds them, and any other hides a name it reuses. */
function bindDeclaration({ id, init }: OxcNode, bindings: PropsBindings, readNames: Set<string>): void {
  if (!isOxcNode(id)) {
    return;
  }
  const taken = isOxcNode(init) && init.type === "Identifier" ? bindings.get(nameOf(init) ?? "") : undefined;
  boundNames(id).forEach((name) => bindings.delete(name));
  if (taken !== undefined) {
    keysOf(id).forEach((key) => readNames.add(key));
    bindProps(id, taken, bindings);
  }
}

/** Notes a prop read off the caller's props by name, as in `props.onClick`. */
function noteRead({ object, property }: OxcNode, bindings: PropsBindings, readNames: Set<string>): void {
  const name = nameOf(property);
  if (name !== undefined && bindings.has(nameOf(object) ?? "")) {
    readNames.add(name);
  }
}

/** Returns the bindings a nested function sees: its own parameters hide the names they reuse. */
function bindingsInside(fn: OxcNode, bindings: PropsBindings): PropsBindings {
  const inside = new Map(bindings);
  nodesIn(fn.params)
    .flatMap(boundNames)
    .forEach((name) => inside.delete(name));
  return inside;
}

function contestedPropsOf(sourceText: string, element: OxcNode, bindings: PropsBindings): Array<ContestedProp> {
  const attributes = nodesIn(element.attributes);
  const spreads = attributes.flatMap(({ type, argument }, index) => {
    const name = type === "JSXSpreadAttribute" && isOxcNode(argument) ? nameOf(argument) : undefined;
    const taken = bindings.get(name ?? "");
    return name === undefined || taken === undefined || !isOxcNode(argument)
      ? []
      : [{ index, taken, spread: { start: argument.start, end: argument.end, name } }];
  });
  return attributes.flatMap((attribute, index) => {
    const name = attribute.type === "JSXAttribute" ? nameOf(attribute.name) : undefined;
    if (name === undefined || !HANDLER_OR_REF.test(name)) {
      return [];
    }
    const last = spreads.findLast(({ taken }) => !taken.has(name));
    return last === undefined
      ? []
      : [
          {
            line: lineOfOffset(sourceText, attribute.start),
            raw: firstLineOf(sourceText.slice(attribute.start, attribute.end)),
            name,
            spread: last.spread,
            keepsCallers: last.index > index,
          },
        ];
  });
}

function contestedPropsIn(scan: ComponentScan, node: OxcNode, bindings: PropsBindings): Array<ContestedProp> {
  const own = node.type === "JSXOpeningElement" ? contestedPropsOf(scan.sourceText, node, bindings) : [];
  const inside = isFunctionNode(node) ? bindingsInside(node, bindings) : bindings;
  const nested = childNodes(node).flatMap((child) => contestedPropsIn(scan, child, inside));
  if (node.type === "MemberExpression") {
    noteRead(node, bindings, scan.readNames);
  }
  if (node.type === "VariableDeclarator") {
    bindDeclaration(node, bindings, scan.readNames);
  }
  return [...own, ...nested];
}

/** Returns the contested props of one component, but for one of its own that it composes with the caller's by hand. */
function contestedPropsOfComponent(sourceText: string, component: OxcNode): Array<ContestedProp> {
  const props = firstParameterOf(component);
  if (props === undefined || !isOxcNode(component.body)) {
    return [];
  }
  const scan: ComponentScan = { sourceText, readNames: new Set() };
  const bindings: PropsBindings = new Map();
  bindProps(props, NOTHING_TAKEN, bindings);
  return contestedPropsIn(scan, component.body, bindings).filter(
    ({ name, keepsCallers }) => keepsCallers || !scan.readNames.has(name),
  );
}

/**
 * Finds every handler and `ref` in one `.tsx` source that shares its element with a spread of the caller's props.
 *
 * @remarks Syntax alone decides the candidates: the last of the two on the element stays and the other is lost. Whether
 * a caller can pass one at all is for the type checker, through {@link judgeContestedProp}.
 *
 * @since 0.21.0
 */
export function findContestedProps(filePath: string, sourceText: string): Array<ContestedProp> {
  if (!filePath.endsWith(".tsx") || !SPREAD_AND_HANDLER_OR_REF.test(sourceText)) {
    return [];
  }
  return componentsOf(parseSync(filePath, sourceText).program).flatMap((component) =>
    contestedPropsOfComponent(sourceText, component),
  );
}

/**
 * Judges a contested prop from whether the spread can hold it, or returns `undefined` when no caller can pass one.
 *
 * @param contested - The handler or `ref`, with the spread it shares an element with.
 * @param canHold - What the type checker found, `undefined` when the spread's type did not resolve.
 *
 * @since 0.21.0
 */
export function judgeContestedProp(contested: ContestedProp, canHold: boolean | undefined): Detection | undefined {
  const { line, raw, name, spread, keepsCallers } = contested;
  if (canHold === false) {
    return undefined;
  }
  if (canHold === undefined) {
    return {
      line,
      raw,
      reason: `\`${spread.name}\` did not resolve to a type, so whether a caller can pass \`${name}\` is unknown — fix the type or build what it imports`,
    };
  }
  const loss = keepsCallers ? `a caller's \`${name}\` replaces it` : `it replaces a caller's \`${name}\``;
  return {
    line,
    raw,
    reason: `${loss} through \`{...${spread.name}}\` — take \`${name}\` out of the props and compose the two`,
  };
}
