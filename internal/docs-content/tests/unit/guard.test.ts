import { unified } from "unified";
import { VFile } from "vfile";

import { remarkDocsGuard } from "#guard";
import { parseSource } from "#parse-page";
import { IN_BOTH } from "#tests/support/words";

const FRONTMATTER = "---\ntitle: A page\ndescription: What it is for.\n---\n\n";

async function guard(body: string, frontmatter = FRONTMATTER, page = "en/index.mdx"): Promise<void> {
  const processor = unified().use(remarkDocsGuard, {
    demoNames: new Set(["button-demo"]),
    docsDir: "/docs",
    languages: IN_BOTH,
    pageUrls: new Set(["/", "/guides/first"]),
  });
  const file = new VFile({ path: `/docs/${page}`, value: `${frontmatter}${body}` });

  await processor.run(parseSource(file), file);
}

describe("remarkDocsGuard", () => {
  it("accepts Markdown, comments and vocabulary tags on their own lines", async () => {
    await expect(
      guard(
        [
          "## A heading",
          "### A part of it",
          "## The next one",
          '<Section title="A section">\n\n### A part of the section\n\n</Section>',
          "Prose with `code`, a [link](/guides/first#intro), [the home page](/), a [fragment](#intro) and [a site](https://x.example).",
          "{/* a comment */}",
          '<ComponentPreview name="button-demo" />',
          '<ComponentSource name={"button-demo"} />',
          '<Demo name="button-demo" source="button-demo" />',
          '<Callout type="warning">\n  Inside.\n</Callout>',
          '<InstallCommand package="@codefast/ui" dev />',
          '<FeatureGrid>\n  <Feature title="A" description="B" href="/guides/first#intro" />\n</FeatureGrid>',
        ].join("\n\n"),
      ),
    ).resolves.toBeUndefined();
  });

  it.each([
    ["a heading that skips a level under the title", "### A step", "docs-guard:heading-order"],
    ["a heading that skips a level later on", "## A part\n\n#### A detail", "docs-guard:heading-order"],
    ["a step with no section above it", "<Steps>\n\n### Install it\n\n</Steps>", "docs-guard:heading-order"],
    [
      "a tag whose own heading skips a level",
      '<Paths>\n<Path title="A" description="B">\n<PathPage href="/guides/first" />\n</Path>\n</Paths>',
      "docs-guard:heading-order",
    ],
    ["an import", 'import x from "y";', "docs-guard:esm"],
    ["an export", "export const a = 1;", "docs-guard:esm"],
    ["an expression", "{1 + 1}", "docs-guard:expression"],
    ["a fact outside a sentence", "{{days}}", "docs-guard:expression"],
    ["a link to no page", "See [the guide](/nope).", "docs-guard:link"],
    ["a link definition to no page", "See [the guide][x].\n\n[x]: /nope", "docs-guard:link"],
    ["an unknown tag", "<Unknown />", "docs-guard:tag"],
    ["a raw HTML tag", "<div />", "docs-guard:tag"],
    ["an extra prop", '<ComponentPreview name="button-demo" foo="x" />', "docs-guard:props"],
    ["a prop outside its enum", '<Callout type="info">\n  x\n</Callout>', "docs-guard:props"],
    ["props picked of no part", '<Props pick="type, value" />', "docs-guard:props"],
    ["a non-literal prop", "<ComponentPreview name={demos.first} />", "docs-guard:prop-literal"],
    ["a spread prop", "<ComponentPreview {...props} />", "docs-guard:spread"],
    ["a demo with no file", '<ComponentPreview name="nope-demo" />', "docs-guard:demo"],
    ["a demo source with no file", '<Demo name="button-demo" source="nope-demo" />', "docs-guard:demo"],
    ["a tag inside a paragraph", 'Text <InstallCommand package="x" /> more.', "docs-guard:inline-tag"],
    [
      "children on a self-closing tag",
      '<ComponentSource name="button-demo">\n  x\n</ComponentSource>',
      "docs-guard:children",
    ],
    ["a foreign child", "<FeatureGrid>\n<Steps />\n</FeatureGrid>", "docs-guard:children"],
    ["a tag outside its parent", '<Feature title="A" description="B" />', "docs-guard:parent"],
    ["a top-level heading", "# Title", "docs-guard:h1"],
    ["a fence with no language", "```\nx\n```", "docs-guard:code-fence"],
    ["a fence with a language", "```ts\nconst a = 1;\n```", "docs-guard:code-fence"],
    [
      "a protocol-relative href",
      '<FeatureGrid>\n<Feature title="A" description="B" href="//evil.example" />\n</FeatureGrid>',
      "docs-guard:props",
    ],
    [
      "an external href",
      '<FeatureGrid>\n<Feature title="A" description="B" href="https://x.example" />\n</FeatureGrid>',
      "docs-guard:props",
    ],
    [
      "an href to no page",
      '<FeatureGrid>\n<Feature title="A" description="B" href="/nope" />\n</FeatureGrid>',
      "docs-guard:href",
    ],
    [
      "an expression that is not a literal",
      "<Callout title={`Hi ${name}`}>\n  x\n</Callout>",
      "docs-guard:prop-literal",
    ],
  ])("rejects %s with its position", async (_case, body, rule) => {
    const failure = guard(body);

    await expect(failure).rejects.toMatchObject({ ruleId: rule.split(":")[1], source: "docs-guard" });
    // The body starts on line 6, after the frontmatter; a child's failure points at the child's own line.
    await expect(failure).rejects.toSatisfy(
      (error: { place?: { start?: { line?: number } } }) => (error.place?.start?.line ?? 0) >= 6,
    );
  });

  it.each(["en/index.mdx", "en/brand.mdx", "vi/index.mdx", "vi/brand.mdx"])(
    "takes a home tag on %s, right in the folder of its language",
    async (page) => {
      await expect(guard("<Setup />", FRONTMATTER, page)).resolves.toBeUndefined();
    },
  );

  it.each(["en/guides/first.mdx", "en/guides/index.mdx", "en/components/form/select.mdx", "vi/guides/first.mdx"])(
    "rejects a home tag on %s with its line",
    async (page) => {
      await expect(guard("Some text.\n\n<Setup />", FRONTMATTER, page)).rejects.toMatchObject({
        place: { start: { line: 8 } },
        ruleId: "home",
        source: "docs-guard",
      });
    },
  );

  it.each([
    ['name={"button-demo"}', '<ComponentPreview name={"button-demo"} />'],
    ["title={'Hi'}", "<Callout title={'Hi'}>\n  x\n</Callout>"],
    ['package with "." and "_"', '<InstallCommand package="@scope/name.with_dots" />'],
    ["a picked prop with a hyphen", '<Props pick="Progress: value, aria-label; ProgressTrack: aria-hidden" />'],
  ])("accepts %s", async (_case, body) => {
    await expect(guard(body)).resolves.toBeUndefined();
  });

  it("rejects a page whose frontmatter fails its schema", async () => {
    await expect(guard("Body.", "---\ntitle: A page\n---\n\n")).rejects.toMatchObject({ ruleId: "frontmatter" });
    await expect(guard("Body.", "")).rejects.toMatchObject({ ruleId: "frontmatter" });
  });
});
