import type { ApiBlock, ApiComment, ApiIndex, ApiMember, ApiSymbol } from "@internal/docs-api/model";

const NO_COMMENT: ApiComment = { examples: [], params: [], see: [], summary: [], throws: [], typeParams: [] };

/** An overview with one page, `/api/<slug>`, that has the exports named. */
export function apiIndexOf(slug: string, exports: ReadonlyArray<string>): ApiIndex {
  return {
    categories: [{ pages: [{ description: "", exports, leading: exports, slug, title: slug }], title: "Core" }],
    packageName: "@codefast/di",
    version: "1.0.0",
  };
}

/** A paragraph of a comment. */
export function paragraph(text: string): ApiBlock {
  return { content: [{ kind: "text", text }], kind: "paragraph" };
}

/** A comment that says only what is given. */
export function apiComment(parts: Partial<ApiComment> = {}): ApiComment {
  return { ...NO_COMMENT, ...parts };
}

/** A member of a type: a required property that holds a string and has no comment, but for what is given. */
export function apiMember(name: string, parts: Partial<ApiMember> = {}): ApiMember {
  return {
    ...NO_COMMENT,
    kind: "property",
    name,
    optional: false,
    readonly: false,
    signature: `${name}: string`,
    type: "string",
    ...parts,
  };
}

/** An export: an empty interface without a comment, but for what is given. */
export function apiSymbol(name: string, parts: Partial<ApiSymbol> = {}): ApiSymbol {
  return {
    comment: NO_COMMENT,
    declaredIn: "dist/index.d.ts",
    importPath: "@codefast/di",
    kinds: ["interface"],
    members: [],
    name,
    signature: `interface ${name} {}`,
    ...parts,
  };
}
