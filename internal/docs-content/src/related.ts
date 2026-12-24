import type { Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import { expressionAttribute } from "#literal-props";
import type { RelatedPage } from "#vocabulary";

/**
 * The component pages a `Related` tag's list links, in order; a component's first demo is `<slug>-demo`.
 *
 * @since 0.0.1
 */
export function relatedPages(element: MdxJsxFlowElement): Array<RelatedPage> {
  const pages: Array<RelatedPage> = [];

  visit(element, "link", (link) => {
    pages.push({ demo: `${link.url.split("/").at(-1) ?? ""}-demo`, href: link.url, title: mdastToString(link) });
  });

  return pages;
}

/**
 * Swaps each `Related` tag's list for a `pages` prop, one entry per linked component; the notes beside the links stay
 * in the page's Markdown twin.
 *
 * @remarks
 * Fails on a tag whose list links no page, or a page whose first demo is missing.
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
      }

      element.attributes.push(expressionAttribute("pages", pages));
      element.children = [];
    });
  };
}
