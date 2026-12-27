import path from "node:path";

import type { Root, RootContent } from "mdast";
import type { MdxJsxAttribute, MdxJsxExpressionAttribute } from "mdast-util-mdx";
import type { Node } from "unist";
import { visitParents } from "unist-util-visit-parents";
import type { VFile } from "vfile";
import * as z from "zod";

import { readFrontmatter } from "#frontmatter";
import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";
import { attributeLiteral } from "#literal-props";
import { DEMO_TAGS, isTagName, vocabulary } from "#vocabulary";
import type { TagName } from "#vocabulary";

/**
 * Options for {@link remarkDocsGuard}.
 *
 * @since 0.0.1
 */
export interface DocsGuardOptions extends DocsPlaces {
  /** The demo names a page may reference: the basenames of the files in `docs/demos/`. */
  readonly demoNames: ReadonlySet<string>;
  /** The example names an `<Example>` may reference: the folders under the package's `examples/`. */
  readonly exampleNames?: ReadonlySet<string> | undefined;
  /** Every page URL on the site, which an internal link must match. */
  readonly pageUrls: ReadonlySet<string>;
}

type JsxElement = Extract<RootContent, { type: "mdxJsxFlowElement" | "mdxJsxTextElement" }>;

/**
 * Creates the remark plugin that fails a page on anything outside Markdown plus the tag vocabulary.
 *
 * @remarks
 * Runs after `remark-mdx` and before any plugin that adds nodes, so it sees only what the author wrote. Every failure
 * carries the file, line and column.
 *
 * @since 0.0.1
 */
export function remarkDocsGuard(options: DocsGuardOptions) {
  return (tree: Root, file: VFile): void => {
    // The page's title is its level 1 heading.
    let level = 1;

    readFrontmatter(tree, file);

    visitParents(tree, (node, ancestors) => {
      const content = node as RootContent;

      switch (content.type) {
        case "mdxjsEsm": {
          return file.fail("`import`/`export` is not allowed in docs MDX", content, "docs-guard:esm");
        }
        case "mdxFlowExpression":
        case "mdxTextExpression": {
          if (isCommentOnly(content.data?.estree)) {
            return;
          }

          return file.fail(
            `Expression \`{${content.value}}\` is not allowed; only \`{/* comments */}\`, and a \`{{fact}}\` in a sentence`,
            content,
            "docs-guard:expression",
          );
        }
        case "html": {
          return file.fail("Raw HTML is not allowed in docs MDX", content, "docs-guard:html");
        }
        case "heading": {
          if (content.depth === 1) {
            return file.fail("A page has no `#` heading; its title comes from frontmatter", content, "docs-guard:h1");
          }

          level = nextLevel(level, content.depth, content, file);

          return;
        }
        case "code": {
          return file.fail(
            "Code is never inlined: show a demo file with <ComponentSource>, an example with <Example> or an install with <InstallCommand>",
            content,
            "docs-guard:code-fence",
          );
        }
        case "definition":
        case "link": {
          if (isPagePath(content.url) && !options.pageUrls.has(pagePath(content.url))) {
            return file.fail(`A link to \`${content.url}\` matches no page on this site`, content, "docs-guard:link");
          }

          return;
        }
        case "mdxJsxTextElement": {
          return file.fail(
            `<${content.name ?? ""}> sits on its own block line, not inside a paragraph`,
            content,
            "docs-guard:inline-tag",
          );
        }
        case "mdxJsxFlowElement": {
          level = nextLevel(level, checkElement(content, ancestors, file, options), content, file);

          return;
        }
        default: {
          return;
        }
      }
    });
  };
}

/**
 * The level the page is at after a heading of `depth`, or the same without one. A reader who goes from heading to
 * heading misses a part whose heading skips a level, so a page that does fails.
 */
function nextLevel(level: number, depth: number | undefined, node: RootContent, file: VFile): number {
  if (depth !== undefined && depth > level + 1) {
    return file.fail(
      `A level ${String(depth)} heading comes right under a level ${String(level)} one; put a level ${String(level + 1)} heading above it`,
      node,
      "docs-guard:heading-order",
    );
  }

  return depth ?? level;
}

/** Checks a tag where it stands, and returns the level of the heading it draws. */
function checkElement(
  element: JsxElement,
  ancestors: ReadonlyArray<Node>,
  file: VFile,
  options: DocsGuardOptions,
): number | undefined {
  const name = element.name;

  if (!isTagName(name)) {
    return file.fail(`Unknown tag <${name ?? ""}>; docs pages use only the tag vocabulary`, element, "docs-guard:tag");
  }

  const definition = vocabulary[name];

  // A page right in the folder of its language is a home or a standalone page; one in a folder of it is a docs page.
  if (definition.home === true && path.dirname(file.path) !== pagePlace(file.path, options).root) {
    return file.fail(
      `<${name}> sits only on a home or a standalone page, right in the folder of its language`,
      element,
      "docs-guard:home",
    );
  }

  const props: Record<string, unknown> = {};

  for (const attribute of element.attributes) {
    if (attribute.type === "mdxJsxExpressionAttribute") {
      return failSpread(attribute, file);
    }

    props[attribute.name] = attributeValue(attribute, file);
  }

  const result = definition.props.safeParse(props);

  if (!result.success) {
    return file.fail(`<${name}> props:\n${z.prettifyError(result.error)}`, element, "docs-guard:props");
  }

  if (DEMO_TAGS.includes(name) && !options.demoNames.has(String(props.name))) {
    return file.fail(`<${name} name="${String(props.name)}"> matches no demo file`, element, "docs-guard:demo");
  }

  if (typeof props.source === "string" && !options.demoNames.has(props.source)) {
    return file.fail(`<${name} source="${props.source}"> matches no demo file`, element, "docs-guard:demo");
  }

  if (name === "Example" && !options.exampleNames?.has(String(props.name))) {
    return file.fail(`<Example name="${String(props.name)}"> matches no example folder`, element, "docs-guard:example");
  }

  // A path must open a page; an `Action` or `Promo` may also link a #fragment or another site.
  if (typeof props.href === "string" && isPagePath(props.href) && !options.pageUrls.has(pagePath(props.href))) {
    return file.fail(`<${name} href="${props.href}"> matches no page on this site`, element, "docs-guard:href");
  }

  const parent = ancestors.at(-1);
  const parentName = parent?.type === "mdxJsxFlowElement" ? (parent as JsxElement).name : undefined;
  const requiredParent = "parent" in definition ? definition.parent : undefined;

  if (requiredParent !== undefined && parentName !== requiredParent) {
    return file.fail(`<${name}> sits only inside <${requiredParent}>`, element, "docs-guard:parent");
  }

  checkChildren(element, name, file);

  return definition.heading;
}

function checkChildren(element: JsxElement, name: TagName, file: VFile) {
  const allowed = vocabulary[name].children;

  if (allowed === "markdown") {
    return;
  }

  if (allowed === "none") {
    if (element.children.length > 0) {
      file.fail(`<${name}> is self-closing; it takes no children`, element, "docs-guard:children");
    }

    return;
  }

  for (const child of element.children) {
    const childName = child.type === "mdxJsxFlowElement" ? child.name : undefined;

    if (!(allowed as ReadonlyArray<string>).includes(childName ?? "")) {
      file.fail(`<${name}> holds only ${allowed.map((tag) => `<${tag}>`).join(", ")}`, child, "docs-guard:children");
    }
  }
}

/** Whether a link opens a path on this site, not a fragment of its own page or another site. */
function isPagePath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/** The page an internal link opens: its path without query, fragment or trailing slash. */
function pagePath(href: string): string {
  const path = href.replace(/[?#].*$/, "").replace(/\/+$/, "");

  return path === "" ? "/" : path;
}

function failSpread(attribute: MdxJsxExpressionAttribute, file: VFile): never {
  return file.fail("Spread props are not allowed", attribute, "docs-guard:spread");
}

function attributeValue(attribute: MdxJsxAttribute, file: VFile): unknown {
  const literal = attributeLiteral(attribute);

  if (literal === undefined) {
    const written = typeof attribute.value === "object" && attribute.value !== null ? attribute.value.value : "";

    return file.fail(
      `Prop \`${attribute.name}={${written}}\` is not a literal; write a string, number or boolean`,
      attribute,
      "docs-guard:prop-literal",
    );
  }

  return literal.value;
}

function isCommentOnly(program: { body: ReadonlyArray<unknown> } | null | undefined): boolean {
  return program !== null && program !== undefined && program.body.length === 0;
}
