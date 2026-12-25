import type { PhrasingContent, Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { expressionAttribute } from "#literal-props";
import type { RelatedPage } from "#vocabulary";

/**
 * What follows a link in its list item, `, for a few options.`, as the sentence a card shows, `For a few options.`;
 * empty when it is anything but a comma, then text and inline code.
 */
function reasonOf(after: ReadonlyArray<PhrasingContent>): string {
  let written = "";

  for (const node of after) {
    if (node.type === "text") {
      written += node.value;
    } else if (node.type === "inlineCode") {
      written += `\`${node.value}\``;
    } else {
      return "";
    }
  }

  const reason = /^, (\S.*)$/.exec(written.replaceAll(/\s+/g, " "))?.[1] ?? "";

  return reason.charAt(0).toUpperCase() + reason.slice(1);
}

/**
 * The component pages a `Related` tag's list links, in order; a component's first demo is `<slug>-demo`, and a link
 * with nothing to say for itself has an empty `reason`.
 *
 * @since 0.0.1
 */
export function relatedPages(element: MdxJsxFlowElement): Array<RelatedPage> {
  const pages: Array<RelatedPage> = [];

  visit(element, "paragraph", ({ children }) => {
    for (const [index, node] of children.entries()) {
      if (node.type === "link") {
        pages.push({
          demo: `${node.url.split("/").at(-1) ?? ""}-demo`,
          href: node.url,
          reason: reasonOf(children.slice(index + 1)),
          title: mdastToString(node),
        });
      }
    }
  });

  return pages;
}

/**
 * Swaps each `Related` tag's list for a `pages` prop, one entry per linked component.
 *
 * @remarks
 * Fails on a tag whose list links no page, a page whose first demo is missing, or a link without its reason.
 *
 * @since 0.0.1
 */
export function remarkRelated({ demoNames }: { readonly demoNames: ReadonlySet<string> }) {
  return (tree: Root, file: VFile): void => {
    visit(tree, "mdxJsxFlowElement", (element: MdxJsxFlowElement) => {
      if (element.name !== "Related") {
        return;
      }

      const pages = relatedPages(element);

      if (pages.length === 0) {
        file.fail("<Related> links no component", element, "docs-related:empty");
      }

      for (const page of pages) {
        if (!demoNames.has(page.demo)) {
          file.fail(`<Related> links ${page.href}, which has no "${page.demo}"`, element, "docs-related:demo");
        }

        if (page.reason === "") {
          file.fail(
            `<Related> gives no reason to open ${page.href}: write one after its link, as in "[Select](…), for a long list."`,
            element,
            "docs-related:reason",
          );
        }
      }

      element.attributes.push(expressionAttribute("pages", pages));
      element.children = [];
    });
  };
}
