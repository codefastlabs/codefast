import { readFileSync } from "node:fs";

import type { BlockContent, Code, List, Paragraph, PhrasingContent, Root, RootContent } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { unified } from "unified";
import { VFile } from "vfile";

import type { DocPage } from "#collect";
import { readDemoSource } from "#demo-sources";
import { EXAMPLE_SOURCE_LANG, readExample } from "#example-sources";
import { readFrontmatter } from "#frontmatter";
import { literalProps } from "#literal-props";
import { markdownPath } from "#paths";
import { isTagName, vocabulary } from "#vocabulary";
import type { TagName } from "#vocabulary";

/**
 * Options for {@link pageToMarkdown}.
 */
export interface PageToMarkdownOptions {
  /** Absolute path of the folder that holds `<name>.tsx` demos. */
  readonly demosDir: string;
  /** Absolute path of the package's `examples/`, for a page that shows an `<Example>`. */
  readonly examplesDir?: string | undefined;
  /** Every page of the site, for a `<SectionIndex>`. */
  readonly pages?: ReadonlyArray<Pick<DocPage, "frontmatter" | "url">> | undefined;
}

interface HandlerContext extends PageToMarkdownOptions {
  readonly pageUrl: string;
  readonly props: Readonly<Record<string, unknown>>;
}

type TagHandler = (element: MdxJsxFlowElement, context: HandlerContext) => Array<RootContent>;

const ALERT_BY_CALLOUT: Readonly<Record<string, string>> = {
  danger: "CAUTION",
  note: "NOTE",
  tip: "TIP",
  warning: "WARNING",
};

/**
 * Plain GFM for each tag, typed so a tag added to the vocabulary without a Markdown form fails `tsc`.
 */
const handlers = {
  Callout: (element, { props }) => [
    {
      children: [
        {
          children: [
            {
              type: "html",
              value: `[!${ALERT_BY_CALLOUT[typeof props.type === "string" ? props.type : "note"] ?? "NOTE"}]`,
            },
          ],
          type: "paragraph",
        },
        ...calloutTitle(props.title),
        ...(element.children as Array<BlockContent>),
      ],
      type: "blockquote",
    },
  ],
  ComponentPreview: (_element, { demosDir, props }) => [demoCode(demosDir, String(props.name))],
  ComponentSource: (_element, { demosDir, props }) => [demoCode(demosDir, String(props.name))],
  Example: (_element, { examplesDir, props }) => {
    if (examplesDir === undefined) {
      throw new Error("<Example> needs the package's examples folder");
    }

    const shown = readExample(examplesDir, String(props.name), examplesDir, stringOrUndefined(props.region));

    // One file shows as before; several each name their path, as the page's file tree does.
    const several = shown.files.length > 1;

    return [
      ...shown.files.map((file): Code => ({
        lang: EXAMPLE_SOURCE_LANG,
        meta: several ? file.path : null,
        type: "code",
        value: file.code,
      })),
      { lang: "text", meta: null, type: "code", value: shown.output },
    ];
  },
  Feature: () => {
    throw new Error("<Feature> is serialized by its <FeatureGrid>");
  },
  FeatureGrid: (element) => {
    const list: List = {
      children: element.children.flatMap((child) => {
        if (child.type !== "mdxJsxFlowElement") {
          return [];
        }

        const props = literalProps(child);
        const title: PhrasingContent = { children: [{ type: "text", value: String(props.title) }], type: "strong" };

        return [
          {
            children: [
              {
                children: [
                  typeof props.href === "string" ? { children: [title], type: "link", url: props.href } : title,
                  { type: "text", value: ` — ${String(props.description)}` },
                ],
                type: "paragraph",
              },
            ],
            type: "listItem",
          },
        ];
      }),
      ordered: false,
      spread: false,
      type: "list",
    };

    return [list];
  },
  InstallCommand: (_element, { props }) => [
    {
      lang: "bash",
      meta: null,
      type: "code",
      value: `pnpm add ${props.dev === true ? "-D " : ""}${String(props.package)}`,
    },
  ],
  SectionIndex: (_element, { pageUrl, pages = [] }) => {
    const prefix = pageUrl === "/" ? "/" : `${pageUrl}/`;
    const list: List = {
      children: pages
        .filter((page) => page.url.startsWith(prefix))
        .map((page) => ({
          children: [
            {
              children: [
                { children: [{ type: "text", value: page.frontmatter.title }], type: "link", url: page.url },
                { type: "text", value: ` — ${page.frontmatter.description}` },
              ],
              type: "paragraph",
            },
          ],
          type: "listItem",
        })),
      ordered: false,
      spread: false,
      type: "list",
    };

    return [list];
  },
  Steps: (element) => element.children,
} satisfies Record<TagName, TagHandler>;

/**
 * Serializes a page as plain GFM for `llms.txt` and "Copy page": its title and description, then the body with every
 * tag swapped for its Markdown form and each demo for its source.
 *
 * @remarks
 * Works on the mdast, never on the raw text, so a tag shown inside a code fence stays as written.
 */
export function pageToMarkdown(page: Pick<DocPage, "file" | "url">, options: PageToMarkdownOptions): string {
  const file = new VFile({ path: page.file, value: readFileSync(page.file, "utf8") });
  const tree: Root = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm).use(remarkMdx).parse(file);
  const frontmatter = readFrontmatter(tree, file);
  const body = transform(tree.children, { ...options, pageUrl: page.url });
  const document: Root = {
    children: [
      { children: [{ type: "text", value: frontmatter.title }], depth: 1, type: "heading" },
      { children: [{ type: "text", value: frontmatter.description }], type: "paragraph" },
      ...body,
    ],
    type: "root",
  };

  return unified().use(remarkGfm).use(remarkStringify, { bullet: "-", fences: true, rule: "-" }).stringify(document);
}

function transform(nodes: ReadonlyArray<RootContent>, context: Omit<HandlerContext, "props">): Array<RootContent> {
  return nodes.flatMap((node): Array<RootContent> => {
    if (node.type === "yaml" || node.type === "mdxFlowExpression" || node.type === "mdxTextExpression") {
      return [];
    }

    if (node.type === "mdxJsxFlowElement") {
      if (!isTagName(node.name)) {
        throw new Error(`Unknown tag <${node.name ?? ""}> has no Markdown form`);
      }

      const handler: TagHandler = handlers[node.name];
      // Prose children are converted first; a tag that holds only certain tags reads them raw, from their props.
      const element =
        vocabulary[node.name].children === "markdown"
          ? { ...node, children: transform(node.children, context) as MdxJsxFlowElement["children"] }
          : node;

      return handler(element, { ...context, props: literalProps(node) });
    }

    if ("children" in node && Array.isArray(node.children)) {
      return [{ ...node, children: transform(node.children, context) } as RootContent];
    }

    return [node];
  });
}

function stringOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function calloutTitle(title: unknown): Array<Paragraph> {
  return typeof title === "string"
    ? [{ children: [{ children: [{ type: "text", value: title }], type: "strong" }], type: "paragraph" }]
    : [];
}

function demoCode(demosDir: string, name: string): Code {
  return { lang: "tsx", meta: null, type: "code", value: readDemoSource(demosDir, name) };
}

/**
 * Options for {@link buildLlmsTxt}.
 */
export interface LlmsTxtOptions {
  readonly description: string;
  readonly pages: ReadonlyArray<Pick<DocPage, "frontmatter" | "slug">>;
  /** The site's origin, such as `https://ui.codefastlabs.com`. */
  readonly siteUrl: string;
  readonly title: string;
}

/**
 * Builds a site's `llms.txt`: its title, summary and one link per page to that page's Markdown.
 */
export function buildLlmsTxt(options: LlmsTxtOptions): string {
  const lines = [`# ${options.title}`, "", `> ${options.description}`, "", "## Pages", ""];

  for (const page of options.pages) {
    lines.push(
      `- [${page.frontmatter.title}](${options.siteUrl}${markdownPath(page.slug)}): ${page.frontmatter.description}`,
    );
  }

  return `${lines.join("\n")}\n`;
}
