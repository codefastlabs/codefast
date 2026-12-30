/** One authored page, read without compiling it. */

import path from "node:path";

import type { MdxJsxFlowElement } from "mdast-util-mdx";
import { visit } from "unist-util-visit";

import type { Frontmatter } from "#frontmatter";
import { collectHeadings } from "#headings";
import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";
import { stringProp } from "#literal-props";
import type { TocEntry } from "#manifest";
import { pairPage } from "#outline";
import { parsePage } from "#parse-page";
import { relatedPages } from "#related";
import { isTagName, RENDERED_DEMO_TAGS } from "#vocabulary";

/**
 * One authored page under `docs/`.
 *
 * @since 0.0.1
 */
export interface DocPage {
  /** The demos the page names, so a route can load them with the page and prerender no pending boundary. */
  readonly demos: ReadonlyArray<string>;
  /** Absolute path of the `.mdx` file. */
  readonly file: string;
  readonly frontmatter: Frontmatter;
  /** The language the page is written in, as a language tag. */
  readonly language: string;
  /** The page's path relative to `docs/`, without `.mdx`, as GitHub shows it: its language's folder comes first. */
  readonly sourcePath: string;
  /** Titles of the folders above the page, outermost first. */
  readonly section: ReadonlyArray<string>;
  /** The page's id: its path in its language's folder without `.mdx`, `index` dropped; `""` for the home page. */
  readonly slug: string;
  readonly toc: ReadonlyArray<TocEntry>;
  /** The page's URL path on its site, the same in every language; a site puts a language's prefix before it. */
  readonly url: string;
}

function withoutExtension(folder: string, file: string): string {
  return path.relative(folder, file).split(path.sep).join("/").slice(0, -".mdx".length);
}

/**
 * Parses one page's frontmatter and headings, failing with the page's position on invalid frontmatter.
 *
 * @param file - Absolute path of the page.
 * @param section - Titles of the folders above the page, outermost first.
 * @param places - Where the site's pages are, and what they may name.
 *
 * @since 0.0.1
 */
export function readPage(file: string, section: ReadonlyArray<string>, places: DocsPlaces): DocPage {
  const place = pagePlace(file, places);
  const { frontmatter, tree } = parsePage(file, place.facts);
  const address = withoutExtension(place.root, file);
  const slug = address === "index" ? "" : address.replace(/\/index$/, "");
  const demos = new Set<string>();

  // A page that is not in step with its English one fails when it is compiled, with the place of the fault.
  pairPage(tree, file, places);

  visit(tree, "mdxJsxFlowElement", (element: MdxJsxFlowElement) => {
    if (element.name === "Related") {
      for (const page of relatedPages(element)) {
        demos.add(page.demo);
      }
    }

    const name = stringProp(element, "name");

    if (name !== undefined && isTagName(element.name) && RENDERED_DEMO_TAGS.includes(element.name)) {
      demos.add(name);
    }
  });

  return {
    demos: [...demos],
    file,
    frontmatter,
    language: place.language,
    section,
    slug,
    sourcePath: withoutExtension(places.docsDir, file),
    toc: collectHeadings(tree, { file, places }),
    url: `/${slug}`,
  };
}
