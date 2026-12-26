import type { Program } from "estree";
import { valueToEstree } from "estree-util-value-to-estree";
import type { Root } from "mdast";
import type { VFile } from "vfile";

/**
 * Exports a page's TOC from its compiled module, so a route loader reads it with the page chunk.
 *
 * @remarks
 * Runs last: the guard has already rejected authored `export`, so this is the only export a page has beside itself.
 *
 * @since 0.0.1
 */
export function remarkPageExports() {
  return (tree: Root, file: VFile): void => {
    const program: Program = {
      body: [exportConst("toc", file.data.toc ?? [])],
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
