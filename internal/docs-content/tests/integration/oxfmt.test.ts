import type { Nodes, Root } from "mdast";
import { format } from "oxfmt";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import { vocabulary } from "#vocabulary";
import type { TagName } from "#vocabulary";

/**
 * How a page writes each tag, inside the parent it needs; typed by the vocabulary, so a new tag fails `tsc` until it has
 * a sample.
 */
const SAMPLES: Readonly<Record<TagName, string>> = {
  Action: '<Action href="/guides/first" label="Get started" variant="primary" />',
  Anatomy:
    '<Anatomy write="Card, CardHeader and CardContent" renders="the border">\n\n- `Card`\n  - `CardHeader`\n\n</Anatomy>',
  ApiCategories: '<ApiCategories examples="button, input" />',
  Baseline: "<Baseline />",
  BuildingBlocks: '<BuildingBlocks hooks="use-media-query">\n\nA closing note.\n\n</BuildingBlocks>',
  Callout: '<Callout type="warning" title="Before you start">\n\nIt takes **Markdown**.\n\n</Callout>',
  Chain:
    '<Chain caption="Each needs the next.">\n<ChainLink name="Checkout" note="singleton" tone="fault" />\n<ChainLink name="Request" note="scoped" />\n</Chain>',
  ChainLink: '<Chain caption="Each needs the next.">\n<ChainLink name="Checkout" note="singleton" />\n</Chain>',
  ComponentPreview: '<ComponentPreview name="button-demo" align="start" frame="md" />',
  ComponentSource: '<ComponentSource name="button-demo" region="usage" title="app/page.tsx" />',
  ConsentFigure: "<ConsentFigure />",
  Demo: '<Demo name="button-demo" source="button-demo" />',
  Download: '<Downloads>\n<Download file="/brand/mark.svg" label="The mark" note="SVG" />\n</Downloads>',
  Downloads: '<Downloads>\n<Download file="/brand/mark.svg" label="The mark" note="SVG" />\n</Downloads>',
  Example: '<Example name="01-basic-tokens" region="main" />',
  Feature:
    '<FeatureGrid>\n<Feature title="Typed" eyebrow="Types" problem="A wrong token compiles." href="/guides/first" description="A description long enough that the formatter has to break the tag across several lines." />\n</FeatureGrid>',
  FeatureGrid: '<FeatureGrid variant="pairs">\n<Feature title="Typed" description="Checked by tsc." />\n</FeatureGrid>',
  Fit: "<Fit>\n\n### Use it when\n\n- one\n- two\n\n### Use another when\n\n- three\n\n</Fit>",
  Hero: '<Hero>\n\nA lead with `code`.\n\n<Action href="#start" label="Start" />\n\n</Hero>',
  InstallCommand: '<InstallCommand package="@codefast/ui react" dev />',
  LatestRelease: "<LatestRelease />",
  MarkColors: "<MarkColors />",
  MarkSpecimen: '<MarkSpecimen variant="lockup" />',
  PackageGrid: "<PackageGrid />",
  PackageMap: "<PackageMap />",
  PageLink: '<PageLink href="/api/button" label="Button in the API tab" />',
  Path: '<Paths>\n<Path title="A new app" description="Three pages.">\n<PathPage href="/guides/first" />\n</Path>\n</Paths>',
  PathPage:
    '<Paths>\n<Path title="A new app" description="Three pages.">\n<PathPage href="/guides/first" label="First" />\n</Path>\n</Paths>',
  Paths:
    '<Paths intro="Pick one.">\n<Path title="A new app" description="Three pages.">\n<PathPage href="/guides/first" />\n</Path>\n</Paths>',
  Promo:
    '<Promo eyebrow="Also" title="Dấu" href="https://dau.example" label="Open" lang="vi" sample="tieengs" result="tiếng">\n\nProse.\n\n</Promo>',
  Props: '<Props pick="Accordion: type, value; AccordionItem: disabled" />',
  Reference: '<Reference description="Every export." />',
  Related:
    "<Related>\n\n- [Input](/components/form/input), for text.\n- [Select](/components/form/select), for a list.\n\n</Related>",
  ReleaseList: "<ReleaseList />",
  Requirements: "<Requirements />",
  Section:
    '<Section title="Start here" label="Every guide" href="/guides">\n\n<Steps>\n\n### One\n\n</Steps>\n\n</Section>',
  SectionIndex: "<SectionIndex />",
  Setup: "<Setup />",
  Specimen: '<Specimen name="button-demo" />',
  Steps: '<Steps>\n\n### Install it\n\n<InstallCommand package="@codefast/ui" />\n\n### Use it\n\nText.\n\n</Steps>',
  ThemeToken: '<ThemeTokens>\n<ThemeToken name="primary" role="Actions" />\n</ThemeTokens>',
  ThemeTokens: '<ThemeTokens>\n<ThemeToken name="primary" role="Actions" />\n</ThemeTokens>',
  TypeSpecimen: '<TypeSpecimen family="Inter">\n\nThe quick brown fox.\n\n</TypeSpecimen>',
};

const PROSE =
  "A paragraph with `code`, **bold**, a [link](/guides/first) and enough words after them that the formatter wraps it onto a second line.";

function parse(source: string): Root {
  return unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm).use(remarkMdx).parse(source);
}

/** The tree without what a formatter may change: positions, the parsed form of an attribute, and where a line wraps. */
function shape(tree: Root): Root {
  visit(tree, (node: Nodes) => {
    delete node.position;
    delete node.data;

    if (node.type === "text") {
      node.value = node.value.replaceAll(/\s+/g, " ");
    }

    if (node.type === "mdxJsxFlowElement") {
      for (const attribute of node.attributes) {
        delete attribute.position;
      }
    }
  });

  return tree;
}

describe("oxfmt on the tag vocabulary", () => {
  it.each(Object.keys(vocabulary) as Array<TagName>)("keeps the tree of a page that writes <%s>", async (tag) => {
    const source = `---\ntitle: A page\ndescription: What it is for.\n---\n\n${PROSE}\n\n${SAMPLES[tag]}\n\n{/* a comment */}\n\n${PROSE}\n`;
    // What oxfmt.config.ts sets for MDX.
    const { code, errors } = await format("page.mdx", source, { printWidth: 120, proseWrap: "always" });

    expect(errors).toEqual([]);
    expect(source).toContain(`<${tag}`);
    expect(code).not.toBe(source);
    expect(shape(parse(code))).toEqual(shape(parse(source)));
  });
});
