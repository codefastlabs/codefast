import type { Program } from "estree";
import { valueToEstree } from "estree-util-value-to-estree";
import type { Root } from "mdast";
import type { VFile } from "vfile";

import { readFrontmatter } from "#frontmatter";

/**
 * Exports a page's frontmatter and TOC from its compiled module, so a route loader reads them with the page chunk.
 *
 * @remarks
 * Runs last: the guard has already rejected authored `export`, so these are the only exports a page has.
 *
 * @since 0.0.0
 */
export function remarkPageExports() {
  return (tree: Root, file: VFile): void => {
    const program: Program = {
      body: [exportConst("frontmatter", readFrontmatter(tree, file)), exportConst("toc", file.data.toc ?? [])],
      sourceType: "module",
      type: "Program",
    };

    tree.children.push({ data: { estree: program }, type: "mdxjsEsm", value: "" });
  };
}

function exportConst(name: string, value: unknown): Program["body"][number] {
  return {
    declaration: {
      declarations: [{ id: { name, type: "Identifier" }, init: valueToEstree(value), type: "VariableDeclarator" }],
      kind: "const",
      type: "VariableDeclaration",
    },
    attributes: [],
    source: null,
    specifiers: [],
    type: "ExportNamedDeclaration",
  };
}
