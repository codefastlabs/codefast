import type { Root } from "mdast";
import type { Node } from "unist";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";

/**
 * Values a site computes at build, such as how many components its package exports, that a page names as `{{name}}` in
 * its frontmatter, its text or a tag's string prop, so the page states a count without keeping it by hand.
 *
 * @remarks
 * `{{Name}}`, capitalized, is the fact `name` with its first letter capitalized, for a count that opens a sentence.
 *
 * @since 0.0.1
 */
export type DocsFacts = Readonly<Record<string, string>>;

const FACT = /\{\{\s*([A-Za-z][\w]*)\s*\}\}/g;

/** A fact in a page's text, where MDX has already taken one pair of its braces for an expression. */
const TEXT_FACT = /^\{\s*[A-Za-z]\w*\s*\}$/;

function factOf(facts: DocsFacts, name: string): string | undefined {
  if (Object.hasOwn(facts, name)) {
    return facts[name];
  }

  const lower = `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  const value = lower !== name && Object.hasOwn(facts, lower) ? facts[lower] : undefined;

  return value === undefined ? undefined : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

/**
 * `text` with each `{{name}}` replaced by its fact, or the name of the first fact `facts` lacks.
 *
 * @since 0.0.1
 */
export function fillFacts(text: string, facts: DocsFacts): { readonly missing?: string; readonly text: string } {
  let missing: string | undefined;
  const filled = text.replaceAll(FACT, (token, name: string) => {
    const value = factOf(facts, name);

    if (value === undefined) {
      missing ??= name;

      return token;
    }

    return value;
  });

  return missing === undefined ? { text: filled } : { missing, text: filled };
}

/**
 * Fills the `{{name}}` facts of a page's frontmatter, of its text and of its tags' string props in place, failing the
 * file at the first fact the site does not hold.
 *
 * @remarks
 * Runs right after parsing, before the frontmatter is read, so the page header, `<title>`, search and `llms.txt` all
 * show the filled text.
 *
 * @param tree - The page as parsed.
 * @param file - The page's file, which a missing fact fails.
 * @param facts - The site's facts.
 *
 * @since 0.0.1
 */
export function applyFacts(tree: Root, file: VFile, facts: DocsFacts): void {
  const fill = (text: string, node: Node): string => {
    const { missing, text: filled } = fillFacts(text, facts);

    if (missing !== undefined) {
      file.fail(`No fact "${missing}" for {{${missing}}}`, node, "docs-guard:facts");
    }

    return filled;
  };

  visit(tree, (node, index, parent) => {
    if (node.type === "yaml") {
      node.value = fill(node.value, node);
    }

    if (
      node.type === "mdxTextExpression" &&
      TEXT_FACT.test(node.value) &&
      parent !== undefined &&
      index !== undefined
    ) {
      parent.children[index] = {
        position: node.position,
        type: "text",
        value: fill(`{${node.value}}`, node),
      };
    }

    if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
      for (const attribute of node.attributes) {
        if (attribute.type === "mdxJsxAttribute" && typeof attribute.value === "string") {
          attribute.value = fill(attribute.value, node);
        }
      }
    }
  });
}

/**
 * The remark plugin form of {@link applyFacts}, which the docs compiler runs before its guard, with the facts in the
 * page's language.
 *
 * @since 0.0.1
 */
export function remarkFacts(places: DocsPlaces) {
  return (tree: Root, file: VFile): void => {
    applyFacts(tree, file, pagePlace(file.path, places).facts);
  };
}
