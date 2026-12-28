/** The JSON shape of an API reference: what the extractor writes and the docs shell renders. */

/**
 * One run of inline comment content.
 *
 * @remarks A `link` names its target as written: a symbol name the shell resolves to an API anchor, or a URL.
 *
 * @since 0.0.0
 */
export type ApiInline =
  | { readonly kind: "code"; readonly text: string }
  | { readonly kind: "emphasis"; readonly text: string }
  | { readonly kind: "link"; readonly target: string; readonly text: string }
  | { readonly kind: "strong"; readonly text: string }
  | { readonly kind: "text"; readonly text: string };

/**
 * A block of comment prose: paragraphs and lists of inline runs, and fenced code kept apart from them.
 *
 * @since 0.0.0
 */
export type ApiBlock =
  | { readonly code: string; readonly kind: "code"; readonly language: string }
  | {
      readonly items: ReadonlyArray<ReadonlyArray<ApiInline>>;
      readonly kind: "list";
      readonly ordered: boolean;
    }
  | { readonly content: ReadonlyArray<ApiInline>; readonly kind: "paragraph" };

/**
 * What a comment says of one name: a parameter, a type parameter, or an error.
 *
 * @since 0.0.0
 */
export interface ApiNamed {
  readonly content: ReadonlyArray<ApiBlock>;
  /** Missing only for an error whose text does not start with its name. */
  readonly name?: string | undefined;
}

/**
 * A documentation comment, parsed with TSDoc into the parts the API page shows.
 *
 * @since 0.0.0
 */
export interface ApiComment {
  /** The text of `@defaultValue`, or of the `@default` other libraries write. */
  readonly defaultValue?: string | undefined;
  readonly deprecated?: ReadonlyArray<ApiBlock> | undefined;
  readonly examples: ReadonlyArray<ReadonlyArray<ApiBlock>>;
  readonly params: ReadonlyArray<ApiNamed>;
  readonly remarks?: ReadonlyArray<ApiBlock> | undefined;
  readonly returns?: ReadonlyArray<ApiBlock> | undefined;
  readonly see: ReadonlyArray<ReadonlyArray<ApiBlock>>;
  readonly since?: string | undefined;
  readonly summary: ReadonlyArray<ApiBlock>;
  readonly throws: ReadonlyArray<ApiNamed>;
  readonly typeParams: ReadonlyArray<ApiNamed>;
}

/**
 * What a declaration is; an export with a type and a value of one name carries two.
 *
 * @since 0.0.0
 */
export type ApiKind = "class" | "const" | "enum" | "function" | "interface" | "namespace" | "type";

/**
 * What a member of a union needs: the property that tells its sides apart, and the values that take the member.
 *
 * @since 0.0.0
 */
export interface ApiCondition {
  readonly member: string;
  /** The values as literals, such as `"single"` with its quotes. */
  readonly values: ReadonlyArray<string>;
}

/**
 * A property or method of an interface, a class, an object type, or an intersection or union of them, with what its
 * comment says; a method that is overloaded is a member an overload.
 *
 * @since 0.0.0
 */
export interface ApiMember extends ApiComment {
  /** What the member needs, when only some sides of a union take it. */
  readonly condition?: ApiCondition | undefined;
  /** The package's interface or class the member is declared on, when that is not the symbol shown. */
  readonly inheritedFrom?: string | undefined;
  /** A method is called; a property, including an accessor, is read. */
  readonly kind: "method" | "property";
  /** The library that declares the member, when the package does not; such members come after the package's own. */
  readonly library?: string | undefined;
  /** The member's name as declared, such as `[Symbol.asyncDispose]`. */
  readonly name: string;
  readonly optional: boolean;
  readonly readonly: boolean;
  /** The member's declaration, without its comment and the semicolon after it. */
  readonly signature: string;
  /**
   * A method's return type or a property's type. It is as written, unless a library or a mapped type declares it: then
   * it is resolved, so a variant shows its values.
   */
  readonly type: string;
}

/**
 * A library that declares too many of a type's members to list them here.
 *
 * @since 0.0.0
 */
export interface ApiLibrary {
  /** Where its own documentation is, from its manifest. */
  readonly homepage?: string | undefined;
  readonly memberCount: number;
  readonly name: string;
}

/**
 * Where a declaration's emitted text came from in the package's sources.
 *
 * @since 0.0.0
 */
export interface ApiSourceLocation {
  /** 1-based line in the source file. */
  readonly line: number;
  /** Path relative to the repository root. */
  readonly path: string;
}

/**
 * One exported name, with every declaration it carries.
 *
 * @since 0.0.0
 */
export interface ApiSymbol {
  readonly comment: ApiComment;
  /** The emitted file that holds the declaration, relative to the package, or the library an export is passed on from. */
  readonly declaredIn: string;
  /** What a consumer imports it from: the package, or the first of its subpaths that exports it. */
  readonly importPath: string;
  readonly kinds: ReadonlyArray<ApiKind>;
  /** The libraries whose members are left out of `members`, for being many. */
  readonly libraries?: ReadonlyArray<ApiLibrary> | undefined;
  readonly members: ReadonlyArray<ApiMember>;
  readonly name: string;
  /** The declarations without comments; a body whose members have rows of their own shows only what no row lists. */
  readonly signature: string;
  /** The signature's lines highlighted as HTML, for inside a `<code>`, when the build supplies a highlighter. */
  readonly signatureHtml?: string | undefined;
  readonly source?: ApiSourceLocation | undefined;
}

/**
 * One API page: a group of exports the outline places together.
 *
 * @since 0.0.0
 */
export interface ApiPage {
  readonly category: string;
  readonly description: string;
  readonly slug: string;
  readonly symbols: ReadonlyArray<ApiSymbol>;
  readonly title: string;
}

/**
 * A page as the API overview lists it, without its symbols.
 *
 * @since 0.0.0
 */
export interface ApiPageSummary {
  readonly description: string;
  /** The page's export names, the runtime values (functions, classes, constants) before the types. */
  readonly exports: ReadonlyArray<string>;
  /** The exports the overview names on the page's row: the outline's `leading`, else the first four of `exports`. */
  readonly leading: ReadonlyArray<string>;
  readonly slug: string;
  readonly title: string;
}

/**
 * The API overview: every page, by category, in outline order.
 *
 * @since 0.0.0
 */
export interface ApiIndex {
  readonly categories: ReadonlyArray<{ readonly pages: ReadonlyArray<ApiPageSummary>; readonly title: string }>;
  /** The package's name, as consumers import it. */
  readonly packageName: string;
  /** The version the reference was built from. */
  readonly version: string;
}
