/** Reads the members an API page lists for a type: the package's own, then those of a library it wraps. */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import type { Node, SourceFile, TypeNode } from "typescript/ast";
import {
  isGetAccessorDeclaration,
  isIndexedAccessTypeNode,
  isLiteralTypeNode,
  isMethodDeclaration,
  isMethodSignatureDeclaration,
  isPropertyDeclaration,
  isPropertySignatureDeclaration,
  isStringLiteral,
  isTypeLiteralNode,
  isUnionTypeNode,
} from "typescript/ast/is";
import { CheckFlags, SymbolFlags, TypeFlags, TypeFormatFlags } from "typescript/sync";
import type { Checker, NodeHandle, Project, Symbol as TypeSymbol, Type } from "typescript/sync";

import { isInternalComment, leadingDocComment, parseComment, stripComments } from "#comment";
import type { ApiCondition, ApiLibrary, ApiMember } from "#model";
import { printDeclaration } from "#signature";

/** A library that declares more of a type's members than this is named with their number instead of listed. */
const LIBRARY_MEMBER_LIMIT = 30;

/**
 * What {@link MemberReader.read} finds on a type.
 *
 * @since 0.0.0
 */
export interface TypeMembers {
  /** The doc comments of the members the package declares, as they are written. */
  readonly comments: ReadonlySet<string>;
  /** The members the package declares: the type's own, then those of its other types. */
  readonly declared: ReadonlyArray<ApiMember>;
  /** The members of each library that is within {@link LIBRARY_MEMBER_LIMIT}. */
  readonly fromLibraries: ReadonlyArray<ApiMember>;
  /** The libraries past that limit. */
  readonly libraries: ReadonlyArray<ApiLibrary>;
}

/** A property of a type, with what it needs when only some sides of a union take it. */
interface Property {
  readonly condition?: ApiCondition | undefined;
  readonly name: string;
  readonly optional: boolean;
  /** The property on each side that takes it: one symbol, unless only some sides of a union do. */
  readonly symbols: ReadonlyArray<TypeSymbol>;
}

interface PackageInfo {
  readonly homepage?: string | undefined;
  readonly name: string;
}

/**
 * Who declares a member: the package that is read, a library it depends on, or the element a component renders, for
 * React's types and TypeScript's own libraries, where every HTML attribute is.
 */
type Origin = PackageInfo | "element" | "package";

/**
 * Lists the members of a package's types, telling who declares each one from the file its declaration is in.
 *
 * @remarks
 * An attribute of the element a component renders is never listed, nor is one a library declares again as React does,
 * such as `className` or `onClick`.
 *
 * @since 0.0.0
 */
export class MemberReader {
  readonly #checker: Checker;
  readonly #declarationRoot: string;
  readonly #origins = new Map<string, Origin>();
  readonly #packages = new Map<string, PackageInfo>();
  readonly #project: Project;
  #elementProps: ReadonlyMap<string, Type> | undefined;

  constructor(project: Project, declarationRoot: string) {
    this.#checker = project.checker;
    this.#declarationRoot = declarationRoot;
    this.#project = project;
  }

  /**
   * The library a declaration file belongs to, or `undefined` for one of the package's own.
   *
   * @since 0.0.0
   */
  libraryOf(file: SourceFile): PackageInfo | undefined {
    const relative = path.relative(this.#declarationRoot, file.fileName);

    return relative.startsWith("..") || path.isAbsolute(relative)
      ? this.#packageOf(path.dirname(file.fileName))
      : undefined;
  }

  /**
   * Reads the members of the type a name declares.
   *
   * @param owner - The name, which its own members are not marked as inherited from.
   * @param symbol - What the name stands for.
   *
   * @since 0.0.0
   */
  read(owner: string, symbol: TypeSymbol): TypeMembers {
    const comments = new Set<string>();
    const own: Array<ApiMember> = [];
    const inherited: Array<ApiMember> = [];
    const byLibrary = new Map<PackageInfo, Array<ApiMember>>();

    for (const property of this.#propertiesOf(this.#checker.getDeclaredTypeOfSymbol(symbol))) {
      if (property.name.startsWith(RADIX_SCOPE_PREFIX)) {
        continue;
      }

      const handles = property.symbols.flatMap(({ declarations }) => declarations);
      const ownNodes = this.#resolve(handles, "package");

      if (ownNodes.length > 0) {
        // Every component styles its element with these; a type that is no component's may hold a `className` as data.
        if (owner.endsWith("Props") && STYLING_PROPS.has(property.name) && this.#isElementProp(property)) {
          continue;
        }

        const parent = property.symbols[0]?.getParent()?.name;
        const inheritedFrom =
          parent === undefined || parent === owner || parent === OBJECT_TYPE_NAME ? undefined : parent;

        (inheritedFrom === undefined ? own : inherited).push(...this.#ownMembers(property, ownNodes, inheritedFrom));

        for (const comment of ownNodes.map(leadingDocComment)) {
          comments.add(comment ?? "");
        }

        continue;
      }

      const library = handles.map((handle) => this.#originOf(handle)).find((origin) => typeof origin === "object");

      if (library === undefined || this.#isElementProp(property)) {
        continue;
      }

      const comment = this.#resolve(handles, library)
        .map(leadingDocComment)
        .find((text) => text !== undefined);

      if (!isInternalComment(comment)) {
        const members = byLibrary.get(library) ?? [];

        members.push(this.#libraryMember(property, comment, library.name));
        byLibrary.set(library, members);
      }
    }

    const libraries = [...byLibrary];

    return {
      comments,
      declared: [...own, ...inherited],
      fromLibraries: libraries.flatMap(([, members]) => (members.length > LIBRARY_MEMBER_LIMIT ? [] : members)),
      libraries: libraries.flatMap(([library, members]) =>
        members.length > LIBRARY_MEMBER_LIMIT ? [{ ...library, memberCount: members.length }] : [],
      ),
    };
  }

  /**
   * The properties of a type.
   *
   * @remarks
   * The checker gives a union those all its sides share, so the ones only some take are read from the sides. A type a
   * table would mislead about has none: a union whose sides no property tells apart, or with a property nothing says
   * when to give, a type with a part that waits for a type parameter, or a branded primitive, whose brand is not there
   * at run time.
   */
  #propertiesOf(type: Type): ReadonlyArray<Property> {
    if ((type.isIntersectionType() ? type.getTypes() : [type]).some(isOpaque)) {
      return [];
    }

    const shared = new Map(this.#checker.getPropertiesOfType(type).map((symbol) => [symbol.name, symbol]));

    if (!type.isUnionType()) {
      return [...shared.values()].map(toProperty);
    }

    const sides = type.getTypes().map((side) => this.#sideOf(side));
    const discriminants = [...shared.keys()].filter((name) => isDiscriminant(name, sides));
    // A literal such as `type` says more about a side than what the side refuses, so it is the first to select one.
    const selectors = [...discriminants, ...[...shared.keys()].filter((name) => isRefusedBySome(name, sides))];

    if (!areToldApart(sides, selectors)) {
      return [];
    }

    const properties: Array<Property> = [];

    for (const name of new Set([...shared.keys(), ...sides.flatMap((side) => [...side.keys()])])) {
      const symbol = shared.get(name);
      const taking = sides.filter((side) => side.get(name)?.isTaken === true);

      if (symbol !== undefined && (taking.length === sides.length || discriminants.includes(name))) {
        properties.push(toProperty(symbol));
      } else if (taking.length > 0) {
        const condition = conditionOf(taking, sides, selectors);

        if (condition === undefined) {
          return [];
        }

        const symbols = taking.flatMap((side) => side.get(name)?.symbol ?? []);

        properties.push({ condition, name, optional: symbols.some(isOptional), symbols });
      }
    }

    return properties;
  }

  #sideOf(type: Type): UnionSide {
    const symbols = this.#checker.getPropertiesOfType(type);
    const types = this.#checker.getTypeOfSymbol(symbols);

    return new Map(
      symbols.map((symbol, index) => {
        const propertyType = types[index];
        const parts = propertyType === undefined ? [] : definedPartsOf(propertyType);
        const isLiteral = parts.every((part) => (part.flags & TypeFlags.Unit) !== 0);

        return [
          symbol.name,
          {
            // A side says that it does not take a property with `theme?: never`.
            isTaken: parts.some((part) => (part.flags & TypeFlags.Never) === 0),
            literal: isLiteral && propertyType !== undefined ? this.#typeText(propertyType) : undefined,
            symbol,
          },
        ];
      }),
    );
  }

  #ownMembers(
    property: Property,
    nodes: ReadonlyArray<Node>,
    inheritedFrom: string | undefined,
  ): ReadonlyArray<ApiMember> {
    const members = nodes.flatMap((node) => {
      const signature = printDeclaration(node).replace(/;$/, "");
      const shape = memberShape(node);

      if (shape === undefined || isHidden(signature)) {
        return [];
      }

      const comment = parseComment(leadingDocComment(node));

      return [
        {
          ...comment,
          ...shape,
          condition: property.condition,
          defaultValue: this.#defaultOf(property, comment.defaultValue),
          inheritedFrom,
          optional: property.optional,
          readonly: /^(?:(?:public|static|abstract|declare)\s+)*readonly\b/.test(signature),
          signature,
        },
      ];
    });
    const [first] = members;

    // Each overload of a method is a member; a property that several sides of a union declare is one.
    return first === undefined || first.kind === "method"
      ? members
      : [{ ...first, type: this.#resolvedType(property, nodes) ?? first.type }];
  }

  /**
   * The type of the package's own property, when the text of its declaration is not it: several sides of a union declare
   * it, it reads the type of another property, or a mapped type such as `VariantProps` made it from the key of a map.
   */
  #resolvedType(property: Property, nodes: ReadonlyArray<Node>): string | undefined {
    const [node] = nodes;
    const written = node !== undefined && isPropertySignatureDeclaration(node) ? node.type : undefined;

    if (written === undefined) {
      return undefined;
    }

    if (nodes.length > 1 || (isUnionTypeNode(written) ? written.types : [written]).some(isIndexedAccessTypeNode)) {
      return this.#inAuthorOrder(this.#typeOf(property), written);
    }

    if (!property.symbols.some(({ checkFlags }) => (checkFlags & CheckFlags.Mapped) !== 0)) {
      return undefined;
    }

    const resolved = this.#typeOf(property);

    // `Omit` and `Pick` are mapped types too, and leave the type as it is written.
    return resolved === this.#typeText(this.#checker.getTypeFromTypeNode(written))
      ? undefined
      : this.#inAuthorOrder(resolved, written);
  }

  /** The checker sorts a union; the keys of a map are in the order their author gave them, such as small to large. */
  #inAuthorOrder(type: string, written: TypeNode): string {
    const keys = this.#mapKeysOf(written);

    return keys.toSorted().join() === type.split(" | ").toSorted().join() ? keys.join(" | ") : type;
  }

  /** The keys of the map a type stands for, which may read it from another property, as `ButtonVariants["size"]` does. */
  #mapKeysOf(written: TypeNode): ReadonlyArray<string> {
    if (isTypeLiteralNode(written)) {
      return written.members.filter(isPropertySignatureDeclaration).map(({ name }) => `"${nameOf(name)}"`);
    }

    if (!isIndexedAccessTypeNode(written)) {
      return [];
    }

    const { indexType, objectType } = written;
    const read =
      isLiteralTypeNode(indexType) && isStringLiteral(indexType.literal)
        ? this.#checker.getPropertyOfType(this.#checker.getTypeFromTypeNode(objectType), indexType.literal.text)
        : undefined;
    const [node] = this.#resolve(read?.declarations ?? [], "package");

    return node !== undefined && isPropertySignatureDeclaration(node) && node.type !== undefined
      ? this.#mapKeysOf(node.type)
      : [];
  }

  /** A library's member, always a property: a callback prop is often declared as a method, `onOpenChange?(open): void`. */
  #libraryMember(property: Property, comment: string | undefined, library: string): ApiMember {
    const parsed = parseComment(comment);
    const type = this.#typeOf(property);

    return {
      ...parsed,
      condition: property.condition,
      defaultValue: this.#defaultOf(property, parsed.defaultValue),
      kind: "property",
      library,
      name: property.name,
      optional: property.optional,
      readonly: false,
      signature: `${property.name}${property.optional ? "?" : ""}: ${type}`,
      type,
    };
  }

  /** A default as the reference writes every value: some comments quote a string with `'`, and some, as Radix's, do not. */
  #defaultOf({ symbols }: Property, comment: string | undefined): string | undefined {
    const written = comment?.replace(/^'([^'"]*)'$/, '"$1"');
    const quoted = `"${written ?? ""}"`;
    const isString =
      written !== undefined &&
      symbols
        .flatMap((symbol) => definedPartsOf(this.#checker.getTypeOfSymbol(symbol)))
        .some((part) => (part.flags & TypeFlags.StringLiteral) !== 0 && this.#checker.typeToString(part) === quoted);

    return isString ? quoted : written;
  }

  #typeOf({ symbols }: Property): string {
    const types = new Set(symbols.map((symbol) => this.#typeText(this.#checker.getTypeOfSymbol(symbol))));

    return types.size === 1
      ? [...types].join("")
      : [...types].map((type) => (type.includes("=>") ? `(${type})` : type)).join(" | ");
  }

  /** A type without the `undefined` an optional property adds, and with a named union of strings spelled out. */
  #typeText(type: Type): string {
    const parts = definedPartsOf(type);
    const [only] = parts;

    if (only === undefined) {
      return "undefined";
    }

    if (parts.length === 1) {
      return this.#checker.typeToString(only, undefined, TYPE_FORMAT);
    }

    if (parts.every((part) => (part.flags & TypeFlags.StringLiteral) !== 0)) {
      return parts.map((part) => this.#checker.typeToString(part, undefined, TYPE_FORMAT)).join(" | ");
    }

    // The checker prints `undefined` last in a union.
    return this.#checker.typeToString(type, undefined, TYPE_FORMAT).replace(/ \| undefined$/, "");
  }

  #resolve(handles: ReadonlyArray<NodeHandle>, origin: Origin): ReadonlyArray<Node> {
    return handles
      .filter((handle) => this.#originOf(handle) === origin)
      .map((handle) => handle.resolve(this.#project))
      .filter((node) => node !== undefined);
  }

  /** Who declares a node, kept by file: the hundreds of attributes of an element are declared in one or two. */
  #originOf(handle: NodeHandle): Origin {
    let origin = this.#origins.get(handle.path);

    if (origin === undefined) {
      origin = this.#readOrigin(handle);
      this.#origins.set(handle.path, origin);
    }

    return origin;
  }

  #readOrigin(handle: NodeHandle): Origin {
    const file = handle.resolve(this.#project)?.getSourceFile();

    if (file === undefined || this.#project.program.isSourceFileDefaultLibrary(file)) {
      return "element";
    }

    const library = this.libraryOf(file);

    if (library === undefined) {
      return "package";
    }

    return library.name === REACT_TYPES ? "element" : library;
  }

  /** The package a directory is in: its nearest manifest with a name, as one without only sets a module format. */
  #packageOf(directory: string): PackageInfo {
    let info = this.#packages.get(directory);

    if (info === undefined) {
      const file = path.join(directory, "package.json");
      const manifest = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Partial<PackageInfo>) : {};
      const parent = path.dirname(directory);

      if (manifest.name === undefined && parent === directory) {
        throw new Error("docs-api: a declaration is in no package");
      }

      info =
        manifest.name === undefined ? this.#packageOf(parent) : { homepage: manifest.homepage, name: manifest.name };
      this.#packages.set(directory, info);
    }

    return info;
  }

  /** Whether a property is one every element has, declared again with the type React gives it. */
  #isElementProp({ name, symbols: [symbol] }: Property): boolean {
    this.#elementProps ??= this.#readElementProps();

    const elementType = this.#elementProps.get(name);

    if (elementType === undefined || symbol === undefined) {
      return false;
    }

    const type = this.#checker.getTypeOfSymbol(symbol);

    return this.#checker.isTypeAssignableTo(type, elementType) && this.#checker.isTypeAssignableTo(elementType, type);
  }

  /** The props in {@link ELEMENT_PROP} with the types React gives them on an element that has no props of its own. */
  #readElementProps(): ReadonlyMap<string, Type> {
    const { program } = this.#project;
    const entry = program.getSourceFileNames().find((file) => file.endsWith(`/${REACT_TYPES}/index.d.ts`));
    const sourceFile = entry === undefined ? undefined : program.getSourceFile(entry);
    const react = sourceFile === undefined ? undefined : this.#checker.getSymbolAtLocation(sourceFile);
    const jsx = react === undefined ? undefined : this.#exportOf(react, "JSX");
    const elements = jsx === undefined ? undefined : this.#exportOf(jsx, "IntrinsicElements");
    const section =
      elements === undefined
        ? undefined
        : this.#checker.getPropertyOfType(this.#checker.getDeclaredTypeOfSymbol(elements), "section");

    if (section === undefined) {
      return new Map();
    }

    return new Map(
      this.#checker
        .getPropertiesOfType(this.#checker.getTypeOfSymbol(section))
        .filter(({ name }) => ELEMENT_PROP.test(name))
        .map((prop) => [prop.name, this.#checker.getTypeOfSymbol(prop)]),
    );
  }

  #exportOf(container: TypeSymbol, name: string): TypeSymbol | undefined {
    return this.#checker.getExportsOfModule(container).find((symbol) => symbol.name === name);
  }
}

/**
 * The props that mean the same on every element. React's other global attributes, such as `defaultChecked`, are a
 * component's own when a library declares them.
 */
const ELEMENT_PROP = /^(?:aria-.+|children|className|dangerouslySetInnerHTML|id|on[A-Z].+|style)$/;

/** Radix passes a component's context scope down as a prop of this name, for its own parts to read. */
const RADIX_SCOPE_PREFIX = "__scope";

const REACT_TYPES = "@types/react";

const STYLING_PROPS: ReadonlySet<string> = new Set(["className", "style"]);

const TYPE_FORMAT = TypeFormatFlags.NoTruncation | TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

/** What the checker calls the symbol of an object type written in place, such as the right side of a type alias. */
const OBJECT_TYPE_NAME = "__type";

/** One side of a union: each property, whether the side takes it, and its text when it is a literal. */
type UnionSide = ReadonlyMap<
  string,
  { readonly isTaken: boolean; readonly literal: string | undefined; readonly symbol: TypeSymbol }
>;

/** Whether a type is a primitive, or waits for a type parameter to have members. */
function isOpaque(type: Type): boolean {
  return (
    (type.flags & (TypeFlags.Primitive | TypeFlags.Instantiable)) !== 0 ||
    (type.isMappedType() && (type.getConstraintType().flags & TypeFlags.Instantiable) !== 0)
  );
}

function toProperty(symbol: TypeSymbol): Property {
  return { name: symbol.name, optional: isOptional(symbol), symbols: [symbol] };
}

function isOptional(symbol: TypeSymbol): boolean {
  return (symbol.flags & SymbolFlags.Optional) !== 0;
}

function definedPartsOf(type: Type): ReadonlyArray<Type> {
  return (type.isUnionType() ? type.getTypes() : [type]).filter((part) => (part.flags & TypeFlags.Undefined) === 0);
}

/** Whether a property is a literal on each side of a union, and not the same one on all. */
function isDiscriminant(name: string, sides: ReadonlyArray<UnionSide>): boolean {
  const literals = sides.map((side) => side.get(name)?.literal);

  return literals.every((literal) => literal !== undefined) && new Set(literals).size > 1;
}

/** Whether some sides of a union refuse a property that others take, as `render?: never` does. */
function isRefusedBySome(name: string, sides: ReadonlyArray<UnionSide>): boolean {
  const answers = new Set(sides.map((side) => side.get(name)?.isTaken));

  return answers.has(false) && answers.has(true);
}

/** Whether no two sides of a union have the same literals for all the properties that select a side. */
function areToldApart(sides: ReadonlyArray<UnionSide>, selectors: ReadonlyArray<string>): boolean {
  return new Set(sides.map((side) => selectors.map((name) => side.get(name)?.literal).join())).size === sides.length;
}

/** What the sides that take a property have in common: the selecting property whose literals no other side has. */
function conditionOf(
  taking: ReadonlyArray<UnionSide>,
  sides: ReadonlyArray<UnionSide>,
  selectors: ReadonlyArray<string>,
): ApiCondition | undefined {
  const others = sides.filter((side) => !taking.includes(side));

  for (const member of selectors) {
    const values = new Set(taking.map((side) => side.get(member)?.literal));

    // A side that takes any string or function there has no value to name.
    if (!values.has(undefined) && !others.some((side) => values.has(side.get(member)?.literal))) {
      return { member, values: [...values].filter((value) => value !== undefined) };
    }
  }

  return undefined;
}

/**
 * What a member of a type is, or `undefined` for one without a row: a call signature, a constructor or an index signature.
 *
 * @since 0.0.0
 */
export function memberShape(node: Node): Pick<ApiMember, "kind" | "name" | "type"> | undefined {
  if (isMethodSignatureDeclaration(node) || isMethodDeclaration(node)) {
    return { kind: "method", name: nameOf(node.name), type: writtenType(node.type) };
  }

  if (isPropertySignatureDeclaration(node) || isGetAccessorDeclaration(node)) {
    return { kind: "property", name: nameOf(node.name), type: writtenType(node.type) };
  }

  if (isPropertyDeclaration(node)) {
    // The compiler declares a readonly literal by its value alone, as in `readonly code = "FULL"`.
    return { kind: "property", name: nameOf(node.name), type: writtenType(node.type ?? node.initializer) };
  }

  return undefined;
}

/**
 * Whether a class keeps a member to itself, by its declaration as printed.
 *
 * @since 0.0.0
 */
export function isHidden(signature: string): boolean {
  return /^(?:#|(?:private|protected)\b)/.test(signature);
}

/** A name without the quotes one such as `"aria-label"` is declared in. */
function nameOf(name: Node): string {
  return isStringLiteral(name) ? name.text : name.getText(name.getSourceFile());
}

function writtenType(type: Node | undefined): string {
  return type === undefined ? "" : stripComments(type.getText(type.getSourceFile()));
}
