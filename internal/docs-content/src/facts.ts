import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

/**
 * Values a site computes at build, such as how many components its package exports, that a page names as `{{name}}` in
 * its frontmatter or in a tag's string prop, so the page states a count without keeping it by hand.
 */
export type DocsFacts = Readonly<Record<string, string>>;

const FACT = /\{\{\s*([A-Za-z][\w]*)\s*\}\}/g;

/**
 * `text` with each `{{name}}` replaced by its fact, or the name of the first fact `facts` lacks.
 */
export function fillFacts(text: string, facts: DocsFacts): { readonly missing?: string; readonly text: string } {
  let missing: string | undefined;
  const filled = text.replaceAll(FACT, (token, name: string) => {
    const value = Object.hasOwn(facts, name) ? facts[name] : undefined;

    if (value === undefined) {
      missing ??= name;

      return token;
    }

    return value;
  });

  return missing === undefined ? { text: filled } : { missing, text: filled };
}

/**
 * Fills the `{{name}}` facts of a page's frontmatter and of its tags' string props in place, failing the file at the
 * first fact the site does not compute.
 *
 * @remarks
 * Runs right after parsing, before the frontmatter is read, so the page header, `<title>`, search and `llms.txt` all
 * show the filled text.
 */
export function applyFacts(tree: Root, file: VFile, facts: DocsFacts): void {
  visit(tree, (node) => {
    if (node.type === "yaml") {
      const { missing, text } = fillFacts(node.value, facts);

      if (missing !== undefined) {
        file.fail(`No fact "${missing}" for {{${missing}}}`, node, "docs-guard:facts");
      }

      node.value = text;
    }

    if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
      for (const attribute of node.attributes) {
        if (attribute.type !== "mdxJsxAttribute" || typeof attribute.value !== "string") {
          continue;
        }

        const { missing, text } = fillFacts(attribute.value, facts);

        if (missing !== undefined) {
          file.fail(`No fact "${missing}" for {{${missing}}}`, node, "docs-guard:facts");
        }

        attribute.value = text;
      }
    }
  });
}

/**
 * The remark plugin form of {@link applyFacts}, which the docs compiler runs before its guard.
 */
export function remarkFacts(options: { readonly facts: DocsFacts }) {
  return (tree: Root, file: VFile): void => {
    applyFacts(tree, file, options.facts);
  };
}
