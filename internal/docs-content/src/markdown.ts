import type { ApiInline, ApiPage } from "@internal/docs-api/model";
import { hasDefaults, pickProps } from "@internal/docs-api/props";
import type { PickedPart, PickedProp } from "@internal/docs-api/props";
import type {
  BlockContent,
  Code,
  Heading,
  List,
  Paragraph,
  PhrasingContent,
  Root,
  RootContent,
  Table,
  TableRow,
} from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkGfm from "remark-gfm";
import remarkStringify from "remark-stringify";
import { unified } from "unified";

import { demoFile, demoLang, readDemoSource } from "#demo-sources";
import { EXAMPLE_SOURCE_LANG, quotesExample, readExample } from "#example-sources";
import type { DocsFacts } from "#facts";
import { literalProps } from "#literal-props";
import type { DocPage } from "#page";
import { parsePage } from "#parse-page";
import { componentSlug, markdownPath } from "#paths";
import { isTagName, vocabulary } from "#vocabulary";
import type { StoredItem, TagName, TagProps } from "#vocabulary";

/**
 * Options for {@link pageToMarkdown}.
 *
 * @since 0.0.1
 */
export interface PageToMarkdownOptions {
  /** The pages of the package's API reference, for a component page that shows `<Props>`. */
  readonly apiPages?: ReadonlyArray<ApiPage> | undefined;
  /** Absolute path of the folder that holds the demos. */
  readonly demosDir: string;
  /** Absolute path of the package's `examples/`, for a page that shows an `<Example>`. */
  readonly examplesDir?: string | undefined;
  /** The `{{name}}` values the page may name in its language: {@link DocsFacts}. */
  readonly facts?: DocsFacts | undefined;
  /**
   * The packages an `<InstallCommand>` adds for its `package`, with the peers the site installs it with; the package
   * alone without this.
   */
  readonly installPackages?: ((packageName: string, dev: boolean) => ReadonlyArray<string>) | undefined;
  /** Every page of the site, for a `<SectionIndex>`. */
  readonly pages?: ReadonlyArray<Pick<DocPage, "frontmatter" | "url">> | undefined;
  /** The generated reference a `<Reference>` opens; the API reference without this. */
  readonly reference?: ReferenceLink | undefined;
  /** What a `<StoredItems>` lists, in order. */
  readonly storedItems?: ReadonlyArray<StoredItem> | undefined;
}

/**
 * The generated reference of a site: its title and the path of its index.
 *
 * @since 0.0.1
 */
export interface ReferenceLink {
  readonly href: string;
  readonly title: string;
}

const API_REFERENCE: ReferenceLink = { href: "/api", title: "API reference" };

interface PageContext extends PageToMarkdownOptions {
  readonly pageFile: string;
  readonly pageUrl: string;
}

type TagHandler<Name extends TagName> = (
  element: MdxJsxFlowElement,
  context: PageContext & { readonly props: TagProps<Name> },
) => Array<RootContent>;

const ALERT_BY_CALLOUT: Readonly<Record<NonNullable<TagProps<"Callout">["type"]>, string>> = {
  danger: "CAUTION",
  note: "NOTE",
  tip: "TIP",
  warning: "WARNING",
};

/**
 * Plain GFM for each tag, typed so a tag added to the vocabulary without a Markdown form fails `tsc`, as does one that
 * reads a prop the tag does not have.
 */
const handlers: { readonly [Name in TagName]: TagHandler<Name> } = {
  Action: (_element, { props }) => [paragraph([link(props.href, [text(props.label)])])],
  Anatomy: (element, { props }) => [
    ...(element.children as Array<RootContent>),
    paragraph([text(`You write: ${props.write}`)]),
    ...(props.renders === undefined ? [] : [paragraph([text(`It renders for you: ${props.renders}`)])]),
  ],
  ApiCategories: () => [paragraph([link("/components", [text("Components, by category")])])],
  Baseline: () => [],
  BuildingBlocks: (element) => element.children,
  Callout: (element, { props }) => [
    {
      children: [
        {
          children: [
            {
              type: "html",
              value: `[!${ALERT_BY_CALLOUT[props.type ?? "note"]}]`,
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
  Chain: (element, { props }) => [
    paragraph(
      childTags(element, "ChainLink").flatMap(({ name, note, tone }, index): Array<PhrasingContent> => [
        ...(index === 0 ? [] : [text(" → ")]),
        inlineCodeOf(name),
        text(` (${tone === undefined ? "" : `${tone === "fault" ? "at fault" : "picked"}: `}${note})`),
      ]),
    ),
    paragraph([text(props.caption)]),
  ],
  ChainLink: () => {
    throw new Error("<ChainLink> is serialized by its <Chain>");
  },
  ComponentPreview: (_element, { demosDir, props }) => [demoCode(demosDir, props.name)],
  ComponentSource: (_element, { demosDir, props }) => [demoCode(demosDir, props.name, props.region)],
  ConsentFigure: () => [],
  Demo: (_element, { demosDir, props }) => (props.source === undefined ? [] : [demoCode(demosDir, props.source)]),
  Download: () => {
    throw new Error("<Download> is serialized by its <Downloads>");
  },
  Downloads: (element) => [
    bulletList(
      childTags(element, "Download").map(({ file, label, note }) => [link(file, [text(label)]), text(` — ${note}`)]),
    ),
  ],
  Example: (_element, { examplesDir, pageFile, props }) => {
    if (examplesDir === undefined) {
      throw new Error("<Example> needs the package's examples folder");
    }

    const shown = readExample(examplesDir, props.name, examplesDir, props.region);

    // Away from its own page, as on the page, an example is a quote of its entry's code.
    if (quotesExample(pageFile, props.name)) {
      const entry = shown.files[0];

      return entry === undefined ? [] : [{ lang: EXAMPLE_SOURCE_LANG, meta: null, type: "code", value: entry.code }];
    }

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
  FeatureGrid: (element) => [
    bulletList(
      childTags(element, "Feature").map(({ description, eyebrow, href, problem, title }) => {
        const name: PhrasingContent = { children: inlineCode(title), type: "strong" };

        return [
          ...(eyebrow === undefined ? [] : [text(`${eyebrow}: `)]),
          ...(problem === undefined ? [] : [...inlineCode(problem), text(": ")]),
          href === undefined ? name : link(href, [name]),
          text(" — "),
          ...inlineCode(description),
        ];
      }),
    ),
  ],
  Fit: (element) => element.children,
  Hero: (element) => element.children,
  InstallCommand: (_element, { installPackages, props }) => {
    const { dev = false, package: names } = props;
    const packages = new Set(names.split(" ").flatMap((name) => installPackages?.(name, dev) ?? [name]));

    return [
      {
        lang: "bash",
        meta: null,
        type: "code",
        value: `pnpm add ${dev ? "-D " : ""}${[...packages].join(" ")}`,
      },
    ];
  },
  LatestRelease: () => [],
  MarkColors: () => [],
  MarkSpecimen: () => [],
  PackageGrid: () => [],
  PackageMap: () => [],
  PageLink: (_element, { props }) => [paragraph([link(props.href, [text(props.label)])])],
  Path: () => {
    throw new Error("<Path> is serialized by its <Paths>");
  },
  PathPage: () => {
    throw new Error("<PathPage> is serialized by its <Paths>");
  },
  Paths: (element, { pages = [], props: { intro } }) => [
    ...(intro === undefined ? [] : [paragraph([text(intro)])]),
    ...childElements(element, "Path").flatMap((path): Array<RootContent> => {
      const { description, title } = propsOf<"Path">(path);
      const steps = childTags(path, "PathPage").map(({ href, label }) => [
        link(href, [text(label ?? pages.find((page) => page.url === href)?.frontmatter.title ?? href)]),
      ]);

      return [heading(3, title), paragraph([text(description)]), orderedList(steps)];
    }),
  ],
  PrivacyChoices: (_element, { pageUrl }) => [
    paragraph([
      text("Allow or stop analytics with the switch on "),
      link(pageUrl, [text("this page")]),
      text(", or from "),
      { children: [text("Privacy choices")], type: "strong" },
      text(" in the footer of every site. Analytics helps decide which docs to improve first."),
    ]),
  ],
  Promo: (element, { props }) => [
    heading(2, props.title),
    ...(element.children as Array<RootContent>),
    paragraph([link(props.href, [text(props.label)])]),
  ],
  Props: (_element, { apiPages = [], pageUrl, props }) => {
    const slug = componentSlug(pageUrl);
    const apiPage = apiPages.find((page) => page.slug === slug);

    if (apiPage === undefined) {
      throw new Error(`<Props> on ${pageUrl} needs an API page "${slug}"`);
    }

    return propsTables(pickProps(apiPage, props.pick));
  },
  Reference: (_element, { props, reference = API_REFERENCE }) => [
    paragraph([link(reference.href, [text(reference.title)]), text(` — ${props.description}`)]),
  ],
  Related: (element) => element.children,
  ReleaseList: () => [],
  Requirements: () => [],
  Section: (element, { props }) => [
    heading(2, props.title),
    ...(element.children as Array<RootContent>),
    ...(props.href === undefined || props.label === undefined
      ? []
      : [paragraph([link(props.href, [text(props.label)])])]),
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
  Setup: () => [],
  Specimen: () => [],
  Steps: (element) => element.children,
  StoredItems: (element, { storedItems }) => {
    if (storedItems === undefined) {
      throw new Error("<StoredItems> needs the items it lists");
    }

    const head = ["Name", "Where", "Lasts", "Purpose"].map((title) => [text(title)]);
    const rows = storedItems.map(({ lasts, name, purpose, where }) => [
      [inlineCodeOf(name)],
      [text(where)],
      [text(lasts)],
      [text(purpose)],
    ]);

    return [{ children: [head, ...rows].map(tableRow), type: "table" }, ...element.children];
  },
  ThemeToken: () => {
    throw new Error("<ThemeToken> is serialized by its <ThemeTokens>");
  },
  ThemeTokens: (element) => [
    bulletList(
      childTags(element, "ThemeToken").map(({ name, role }) => [inlineCodeOf(`--${name}`), text(` — ${role}`)]),
    ),
  ],
  TypeSpecimen: (element, { props }) => [
    paragraph([{ children: [text(props.family)], type: "strong" }]),
    ...(element.children as Array<RootContent>),
  ],
};

/**
 * Serializes a page as plain GFM for `llms.txt` and "Copy page": its title and description, then the body with every
 * tag swapped for its Markdown form and each demo for its source.
 *
 * @remarks
 * Works on the mdast, never on the raw text, so a tag shown inside a code fence stays as written.
 *
 * @throws Error naming the page when a tag on it cannot be written, such as a `<Props>` that picks a prop the reference
 *   lacks.
 *
 * @since 0.0.1
 */
export function pageToMarkdown(
  page: Pick<DocPage, "file" | "language" | "url">,
  options: PageToMarkdownOptions,
): string {
  const { frontmatter, tree } = parsePage(page.file, { facts: options.facts ?? {}, language: page.language });

  try {
    const document: Root = {
      children: [
        { children: [{ type: "text", value: frontmatter.title }], depth: 1, type: "heading" },
        { children: inlineCode(frontmatter.lead ?? frontmatter.description), type: "paragraph" },
        ...transform(tree.children, { ...options, pageFile: page.file, pageUrl: page.url }),
      ],
      type: "root",
    };

    return unified().use(remarkGfm).use(remarkStringify, { bullet: "-", fences: true, rule: "-" }).stringify(document);
  } catch (error) {
    throw new Error(`${page.file}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

function transform(nodes: ReadonlyArray<RootContent>, context: PageContext): Array<RootContent> {
  return nodes.flatMap((node): Array<RootContent> => {
    if (node.type === "yaml" || node.type === "mdxFlowExpression" || node.type === "mdxTextExpression") {
      return [];
    }

    if (node.type === "mdxJsxFlowElement") {
      if (!isTagName(node.name)) {
        throw new Error(`Unknown tag <${node.name ?? ""}> has no Markdown form`);
      }

      // Prose children are converted first; a tag that holds only certain tags reads them raw, from their props.
      const element =
        vocabulary[node.name].children === "markdown"
          ? { ...node, children: transform(node.children, context) as MdxJsxFlowElement["children"] }
          : node;

      return writeTag(node.name, element, context);
    }

    if ("children" in node && Array.isArray(node.children)) {
      return [{ ...node, children: transform(node.children, context) } as RootContent];
    }

    return [node];
  });
}

function writeTag<Name extends TagName>(
  name: Name,
  element: MdxJsxFlowElement,
  context: PageContext,
): Array<RootContent> {
  return handlers[name](element, { ...context, props: propsOf<Name>(element) });
}

/** The props a page wrote on a tag. The guard has held them to the tag's schema, which has the same type. */
function propsOf<Name extends TagName>(element: Pick<MdxJsxFlowElement, "attributes">): TagProps<Name> {
  return literalProps(element) as TagProps<Name>;
}

function text(value: string): PhrasingContent {
  return { type: "text", value };
}

function link(url: string, children: Array<PhrasingContent>): PhrasingContent {
  return { children, type: "link", url };
}

function paragraph(children: Array<PhrasingContent>): Paragraph {
  return { children, type: "paragraph" };
}

function heading(depth: 2 | 3, value: string): Heading {
  return { children: [text(value)], depth, type: "heading" };
}

function listOf(items: ReadonlyArray<Array<PhrasingContent>>, ordered: boolean): List {
  return {
    children: items.map((children) => ({ children: [paragraph(children)], type: "listItem" })),
    ordered,
    spread: false,
    type: "list",
  };
}

function bulletList(items: ReadonlyArray<Array<PhrasingContent>>): List {
  return listOf(items, false);
}

function orderedList(items: ReadonlyArray<Array<PhrasingContent>>): List {
  return listOf(items, true);
}

/** One table per part, under the part's name: a Markdown table has no row that names a group. */
function propsTables(parts: ReadonlyArray<PickedPart>): Array<RootContent> {
  const defaults = hasDefaults(parts.flatMap((part) => part.props));
  const head = ["Prop", "Type", ...(defaults ? ["Default"] : []), "Description"].map((title) => [text(title)]);

  return parts.flatMap((part): Array<RootContent> => {
    const table: Table = {
      children: [tableRow(head), ...part.props.map((prop) => tableRow(propCells(prop, defaults)))],
      type: "table",
    };

    return [paragraph([inlineCodeOf(part.name)]), table];
  });
}

function propCells(
  { condition, defaultValue, line, name, optional, type }: PickedProp,
  defaults: boolean,
): Array<Array<PhrasingContent>> {
  const notes = [
    ...(optional ? [] : ["required"]),
    ...(condition === undefined ? [] : [`when ${condition.member} is ${condition.values.join(" or ")}`]),
  ];

  return [
    [inlineCodeOf(name), ...(notes.length === 0 ? [] : [text(` (${notes.join(", ")})`)])],
    [inlineCodeOf(type)],
    ...(defaults ? [[defaultValue === undefined ? text("—") : inlineCodeOf(defaultValue)]] : []),
    line.map(apiInline),
  ];
}

function inlineCodeOf(value: string): PhrasingContent {
  return { type: "inlineCode", value };
}

/** A run of a comment's text; a link to another export is its name, since only the API pages give it an address. */
function apiInline(inline: ApiInline): PhrasingContent {
  switch (inline.kind) {
    case "code": {
      return inlineCodeOf(inline.text);
    }
    case "emphasis":
    case "strong": {
      return { children: [text(inline.text)], type: inline.kind };
    }
    case "link": {
      return URL.canParse(inline.target) ? link(inline.target, [text(inline.text)]) : inlineCodeOf(inline.text);
    }
    case "text": {
      return text(inline.text);
    }
  }
}

function tableRow(cells: ReadonlyArray<Array<PhrasingContent>>): TableRow {
  return { children: cells.map((children) => ({ children, type: "tableCell" })), type: "tableRow" };
}

/** Each `name` tag directly inside `element`. */
function childElements(element: MdxJsxFlowElement, name: TagName): Array<MdxJsxFlowElement> {
  return element.children.flatMap((child) =>
    child.type === "mdxJsxFlowElement" && child.name === name ? [child] : [],
  );
}

/** The props of each `name` tag directly inside `element`. */
function childTags<Name extends TagName>(element: MdxJsxFlowElement, name: Name): Array<TagProps<Name>> {
  return childElements(element, name).map((child) => propsOf<Name>(child));
}

/** Text with each `backtick` span as inline code, the way a Feature's description shows it. */
function inlineCode(value: string): Array<PhrasingContent> {
  return value
    .split("`")
    .flatMap((part, index): Array<PhrasingContent> =>
      part === "" ? [] : [index % 2 === 1 ? { type: "inlineCode", value: part } : text(part)],
    );
}

function calloutTitle(title: string | undefined): Array<Paragraph> {
  return title === undefined ? [] : [paragraph([{ children: [text(title)], type: "strong" }])];
}

function demoCode(demosDir: string, name: string, region?: string): Code {
  return {
    lang: demoLang(demoFile(demosDir, name)),
    meta: null,
    type: "code",
    value: readDemoSource(demosDir, name, region),
  };
}

/**
 * Options for {@link buildLlmsTxt}.
 *
 * @since 0.0.1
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
 *
 * @since 0.0.1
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
