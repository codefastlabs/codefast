import path from "node:path";

import type { ApiMember, ApiPage, ApiSymbol } from "@internal/docs-api/model";

import { buildLlmsTxt, pageToMarkdown } from "#markdown";
import type { DataTags, PageToMarkdownOptions } from "#markdown";
import { paragraph, text } from "#nodes";
import { NO_COMMENT } from "#tests/support/api";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { ENGLISH, VIETNAMESE } from "#tests/support/words";

const ACCORDION: ApiPage = {
  category: "Layout",
  description: "Sections.",
  slug: "accordion",
  symbols: [
    { ...symbol("Accordion"), kinds: ["function"] },
    { ...symbol("AccordionItem"), kinds: ["function"] },
    symbol("AccordionProps", [
      member("type", '"multiple" | "single"', { optional: false }),
      member("collapsible", "boolean", {
        condition: { member: "type", values: ['"single"'] },
        defaultValue: "false",
        summary: [
          {
            content: [
              { kind: "text", text: "Whether the " },
              { kind: "strong", text: "open" },
              { kind: "text", text: " one may " },
              { kind: "emphasis", text: "close" },
              { kind: "text", text: "; see " },
              { kind: "link", target: "AccordionItem", text: "AccordionItem" },
              { kind: "text", text: " and " },
              { kind: "link", target: "https://radix-ui.com", text: "Radix" },
              { kind: "text", text: " on " },
              { kind: "code", text: "type" },
              { kind: "text", text: "." },
            ],
            kind: "paragraph",
          },
        ],
      }),
    ]),
    symbol("AccordionItemProps", [member("value", "string", { optional: false })]),
  ],
  title: "Accordion",
};

function member(name: string, type: string, overrides: Partial<ApiMember> = {}): ApiMember {
  return {
    ...NO_COMMENT,
    kind: "property",
    name,
    optional: true,
    readonly: false,
    signature: "",
    summary: [{ content: [{ kind: "text", text: `About ${name}.` }], kind: "paragraph" }],
    type,
    ...overrides,
  };
}

function symbol(name: string, members: ReadonlyArray<ApiMember> = []): ApiSymbol {
  return {
    comment: NO_COMMENT,
    declaredIn: "dist/accordion.d.ts",
    importPath: "@codefast/ui/accordion",
    kinds: ["type"],
    members,
    name,
    signature: "",
  };
}

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

function markdownOf(
  body: string,
  options: Pick<PageToMarkdownOptions, "apiPages" | "dataTags" | "installPackages" | "reference" | "storedItems"> = {},
  url = "/",
): string {
  fixture = writeDocsFixture({ "demos/button-demo.tsx": BUTTON_DEMO, "en/index.mdx": page("Home", body) });

  return pageToMarkdown(
    { file: path.join(fixture.docsDir, "en/index.mdx"), language: "en", url },
    { demosDir: path.join(fixture.docsDir, "demos"), words: ENGLISH, ...options },
  );
}

describe("pageToMarkdown", () => {
  it("opens with the page's title and description, and leaves its frontmatter out", () => {
    expect(markdownOf("Body.")).toBe("# Home\n\nAbout Home.\n\nBody.\n");
  });

  it("shows the region a ComponentSource names, in the language of its file and without the markers", () => {
    fixture = writeDocsFixture({
      "demos/styles.css":
        '@import "tailwindcss";\n/* #region tokens */\n:root {\n  --radius: 1rem;\n}\n/* #endregion */\n',
      "en/index.mdx": page(
        "Home",
        '<ComponentSource name="styles" region="tokens" />\n\n<ComponentSource name="styles" title="The whole file" />',
      ),
    });

    const markdown = pageToMarkdown(
      { file: path.join(fixture.docsDir, "en/index.mdx"), language: "en", url: "/" },
      { demosDir: path.join(fixture.docsDir, "demos"), words: ENGLISH },
    );

    expect(markdown).toContain("```css\n:root {\n  --radius: 1rem;\n}\n```");
    expect(markdown).toContain('The whole file\n\n```css\n@import "tailwindcss";\n:root {');
    expect(markdown).not.toContain("#region");
  });

  it("keeps what a container holds, and leaves out what is only seen", () => {
    const body = [
      "<Steps>\n\n### Install it\n\nOnce.\n\n</Steps>",
      '<ApiCategories examples="button, input" />',
      "<ConsentFigure />",
    ].join("\n\n");

    expect(markdownOf(body)).toBe(
      "# Home\n\nAbout Home.\n\n### Install it\n\nOnce.\n\n[Components, by category](/components)\n",
    );
  });

  it("reads props written as expressions the way the guard does", () => {
    const markdown = markdownOf(
      [
        "<Callout type={'warning'} title={'Hi'}>\n  Inside.\n</Callout>",
        '<ComponentPreview name={"button-demo"} />',
        "<InstallCommand package={'@codefast/ui'} dev={true} />",
      ].join("\n\n"),
    );

    expect(markdown).toContain("> [!WARNING]\n>\n> **Hi**\n>\n> Inside.");
    expect(markdown).toContain('```tsx\nexport default function ButtonDemo() {\n  return "demo";\n}\n```');
    expect(markdown).toContain("```bash\npnpm add -D @codefast/ui\n```");
  });

  it("shows a Demo's source file, and nothing for a Demo that names none", () => {
    expect(markdownOf('<Demo name="button-demo" source="button-demo" />')).toContain(
      '```tsx\nexport default function ButtonDemo() {\n  return "demo";\n}\n```',
    );
    expect(markdownOf('<Demo name="button-demo" />')).not.toContain("```");
  });

  it("links the reference the site has, the API reference unless it names another", () => {
    const body = '<Reference description="Every one." />';

    expect(markdownOf(body)).toContain("[API reference](/api) — Every one.");
    fixture?.remove();
    expect(markdownOf(body, { reference: { href: "/presets", title: "Preset reference" } })).toContain(
      "[Preset reference](/presets) — Every one.",
    );
  });

  it("sets a feature's title in backticks as code", () => {
    expect(markdownOf('<FeatureGrid>\n  <Feature title="`strict`" description="On." />\n</FeatureGrid>')).toContain(
      "**`strict`** — On.",
    );
  });

  it("installs a package with the packages the site adds to it", () => {
    const markdown = markdownOf('<InstallCommand package="@codefast/tv" />', {
      installPackages: (name, dev) => (dev ? [name] : [name, "cn"]),
    });

    expect(markdown).toContain("```bash\npnpm add @codefast/tv cn\n```");
  });

  it("installs several packages with one command", () => {
    expect(markdownOf('<InstallCommand package="@babel/core vite" dev />')).toContain(
      "```bash\npnpm add -D @babel/core vite\n```",
    );
  });

  it("writes a Chain as one line of names and notes, then its caption", () => {
    const links = '<ChainLink name="A" note="needs B" />\n  <ChainLink name="app:B" note="not bound" tone="fault" />';

    expect(markdownOf(`<Chain caption="Each needs the next.">\n  ${links}\n</Chain>`)).toContain(
      "`A` (needs B) → `app:B` (at fault: not bound)\n\nEach needs the next.",
    );
  });

  it("writes an Anatomy as its list of parts, then what a reader writes and what the component renders", () => {
    const parts = "\n\n- `Select`\n  - `SelectTrigger` · `size`\n\n";

    expect(markdownOf(`<Anatomy renders="The chevron." write="Every part.">${parts}</Anatomy>`)).toContain(
      "- `Select`\n  - `SelectTrigger` · `size`\n\nYou write: Every part.\n\nIt renders for you: The chevron.",
    );
    expect(markdownOf(`<Anatomy write="Every part.">${parts}</Anatomy>`)).not.toContain("It renders for you");
  });

  it("writes a PageLink as a link, and a Related as its list with the notes", () => {
    expect(markdownOf('<PageLink href="/api/select" label="Select in the API tab" />')).toContain(
      "[Select in the API tab](/api/select)",
    );
    expect(markdownOf("<Related>\n\n- [Input](/components/form/input), for text.\n\n</Related>")).toContain(
      "- [Input](/components/form/input), for text.",
    );
  });

  it("writes the props a component page picks as one table per part, from its API page", () => {
    const url = "/components/layout/accordion";
    const markdown = markdownOf(
      '<Props pick="Accordion: type, collapsible; AccordionItem: value" />',
      { apiPages: [ACCORDION] },
      url,
    ).replaceAll(/ {2,}/g, " ");

    expect(markdown).toContain("`Accordion`\n\n| Prop | Type | Default | Description |");
    expect(markdown).toContain('| `type` (required) | `"multiple" \\| "single"` | — | About type. |');
    expect(markdown).toContain(
      '| `collapsible` (when type is "single") | `boolean` | `false` | Whether the **open** one may *close*; see `AccordionItem` and [Radix](https://radix-ui.com) on `type`. |',
    );
    expect(markdown).toContain("`AccordionItem`\n\n| Prop | Type | Default | Description |");
    fixture?.remove();
    expect(markdownOf('<Props pick="AccordionItem: value" />', { apiPages: [ACCORDION] }, url)).not.toContain(
      "Default",
    );
  });

  it("says how to change the choice that a PrivacyChoices switches, with a link to the page that has the switch", () => {
    expect(markdownOf("<PrivacyChoices />", {}, "/privacy")).toContain(
      "Allow or stop analytics with the switch on [this page](/privacy), or from **Privacy choices** in the footer",
    );
  });

  it("writes a StoredItems as a table of the items the site gives, then its note", () => {
    const body = "<StoredItems>\n\nAnd `_ga`.\n\n</StoredItems>";
    const storedItems = [
      { lasts: "7 days", name: "sidebar_state", purpose: "Open or closed", where: "Cookie" },
      { lasts: "Until you clear it", name: "sizes", purpose: "The panel sizes", where: "Local storage" },
    ] as const;

    expect(markdownOf(body, { storedItems }).replaceAll(/ {2,}/g, " ").replaceAll(/-{4,}/g, "---")).toContain(
      [
        "| Name | Where | Lasts | Purpose |",
        "| --- | --- | --- | --- |",
        "| `sidebar_state` | Cookie | 7 days | Open or closed |",
        "| `sizes` | Local storage | Until you clear it | The panel sizes |",
        "",
        "And `_ga`.",
      ].join("\n"),
    );
    fixture?.remove();
    expect(() => markdownOf(body)).toThrow("<StoredItems> needs the items it lists");
  });

  it("names the page when a tag on it cannot be written", () => {
    expect(() => markdownOf("<Callout>On the line of its tag.</Callout>")).toThrow(/docs\/en\/index\.mdx: /);
  });

  it("fails on props the page's reference lacks, and on a page with no reference", () => {
    const url = "/components/layout/accordion";

    expect(() => markdownOf('<Props pick="Accordion: style" />', { apiPages: [ACCORDION] }, url)).toThrow(
      'lists no prop "style"',
    );
    fixture?.remove();
    expect(() => markdownOf('<Props pick="Accordion: type" />', {}, url)).toThrow(
      '<Props> on /components/layout/accordion needs an API page "accordion"',
    );
  });

  it("keeps a Callout's title and a Feature's link", () => {
    const markdown = markdownOf(
      [
        '<Callout title="Heads up">\n  Inside.\n</Callout>',
        '<FeatureGrid>\n  <Feature title="Guides" description="How to." href="/guides" />\n  <Feature title="Plain" description="No link." />\n</FeatureGrid>',
      ].join("\n\n"),
    );

    expect(markdown).toContain("> [!NOTE]\n>\n> **Heads up**");
    expect(markdown).toContain("- [**Guides**](/guides) — How to.");
    expect(markdown).toContain("- **Plain** — No link.");
  });

  it("asks the site for what a tag that draws facts says, and fails without an answer", () => {
    const say = (words: string) => () => [paragraph([text(words)])];
    const dataTags: DataTags = {
      Baseline: say("The floors."),
      BuildingBlocks: ({ hooks }) => [paragraph([text(`The hooks: ${hooks ?? "all"}.`)])],
      LatestRelease: say("The newest release."),
      MarkColors: say("The colors."),
      MarkSpecimen: ({ variant }) => [paragraph([text(`The files of the ${variant ?? "mark"}.`)])],
      Name: ({ write }) => [text(`The name ${write}.`)],
      PackageGrid: say("The packages."),
      ReleaseList: say("The releases."),
      Requirements: say("The needs."),
      Setup: say("The steps."),
      Specimen: say("The palettes."),
      ThemeToken: ({ name }) => [text(`The token ${name}.`)],
      TypeSpecimen: say("The weights."),
    };
    const markdown = markdownOf(
      [
        '<Names>\n  <Name write="Codefast" use="The project" avoid="CodeFast" />\n</Names>',
        '<Section title="Packages">\n  <PackageGrid />\n</Section>',
        '<Section title="Lockups">\n  <MarkSpecimen variant="lockup" />\n</Section>',
        '<BuildingBlocks hooks="useOne">\n  A note of the page.\n</BuildingBlocks>',
        '<ThemeTokens>\n  <ThemeToken name="primary" role="Actions" />\n</ThemeTokens>',
      ].join("\n\n"),
      { dataTags },
    );

    expect(markdown).toContain("## Packages\n\nThe packages.");
    expect(markdown).toContain("## Lockups\n\nThe files of the lockup.");
    expect(markdown).toContain("The hooks: useOne.\n\nA note of the page.");
    expect(markdown).toContain("- The name Codefast.");
    expect(markdown).toContain("- The token primary.");
    fixture?.remove();
    expect(() => markdownOf("<Baseline />")).toThrow("<Baseline> needs the facts that it draws");
  });

  it("writes a home page's sections as headings and drops the tags that only show a picture", () => {
    const markdown = markdownOf(
      [
        '<Hero>\n  <Action href="/guides" label="Get started" />\n</Hero>',
        '<Section title="Packages">\n  Install only what you need.\n</Section>',
        '<FeatureGrid variant="list">\n  <Feature title="Tokens" description="Bind a `token` once." />\n  <Feature eyebrow="Then" title="Resolve" description="Get it." />\n</FeatureGrid>',
        "<ConsentFigure />",
      ].join("\n\n"),
    );

    expect(markdown).toContain("[Get started](/guides)");
    expect(markdown).toContain("## Packages\n\nInstall only what you need.");
    expect(markdown).toContain("- **Tokens** — Bind a `token` once.");
    expect(markdown).toContain("- Then: **Resolve** — Get it.");
    expect(markdown).not.toContain("ConsentFigure");
  });

  it("writes each file of an example on its own page as its own fence, naming the path when there are several", () => {
    fixture = writeDocsFixture({
      "examples/01-one/main.ts": "const one = 1;\n",
      "examples/01-one/output.txt": "one\n",
      "examples/02-layers/composition/bootstrap.ts": "export {};\n",
      "examples/02-layers/main.ts": 'import "./composition/bootstrap";\n',
      "examples/02-layers/output.txt": "booted\n",
      "en/01-one.mdx": page("One", '<Example name="01-one" />'),
      "en/02-layers.mdx": page("Layers", '<Example name="02-layers" />'),
    });

    const options = {
      demosDir: path.join(fixture.docsDir, "demos"),
      examplesDir: path.join(fixture.docsDir, "examples"),
      words: ENGLISH,
    };
    const one = pageToMarkdown(
      { file: path.join(fixture.docsDir, "en/01-one.mdx"), language: "en", url: "/examples/basics/01-one" },
      options,
    );
    const layers = pageToMarkdown(
      { file: path.join(fixture.docsDir, "en/02-layers.mdx"), language: "en", url: "/examples/basics/02-layers" },
      options,
    );

    expect(one).toMatch(
      /```bash\n# In a clone of codefastlabs\/codefast on GitHub, in packages\/[^\n]+\nnpx tsx -C source examples\/01-one\/main\.ts\n```/,
    );
    expect(one).toContain("```ts\nconst one = 1;\n```");
    expect(one).toContain("```text\none\n```");
    expect(layers).toContain('```ts main.ts\nimport "./composition/bootstrap";\n```');
    expect(layers).toContain("```ts composition/bootstrap.ts\nexport {};\n```");
    expect(layers).toContain("```text\nbooted\n```");
  });

  it("quotes only an example's entry away from its own page", () => {
    fixture = writeDocsFixture({
      "examples/02-layers/composition/bootstrap.ts": "export {};\n",
      "examples/02-layers/main.ts": 'import "./composition/bootstrap";\n',
      "examples/02-layers/output.txt": "booted\n",
      "en/index.mdx": page("Home", '<Example name="02-layers" />'),
    });

    const markdown = pageToMarkdown(
      { file: path.join(fixture.docsDir, "en/index.mdx"), language: "en", url: "/guides/how-to/layers" },
      {
        demosDir: path.join(fixture.docsDir, "demos"),
        examplesDir: path.join(fixture.docsDir, "examples"),
        words: ENGLISH,
      },
    );

    expect(markdown).toContain('```ts\nimport "./composition/bootstrap";\n```');
    expect(markdown).not.toContain("bootstrap.ts");
    expect(markdown).not.toContain("booted");
  });
});

describe("pageToMarkdown of a translated page", () => {
  /** The Markdown of a Vietnamese page of a component gallery, whose tags all say words of their own. */
  function vietnamese(body: string, options: Partial<PageToMarkdownOptions> = {}): string {
    fixture = writeDocsFixture({ "vi/index.mdx": page("Trang", body) });

    return pageToMarkdown(
      { file: path.join(fixture.docsDir, "vi/index.mdx"), language: "vi", url: "/components/layout/accordion" },
      { apiPages: [ACCORDION], demosDir: path.join(fixture.docsDir, "demos"), words: VIETNAMESE, ...options },
    ).replaceAll(/ {2,}/g, " ");
  }

  it("says what a tag says of its own in the page's language", () => {
    const parts = "\n\n- `Accordion`\n\n";

    expect(vietnamese(`<Anatomy renders="Mũi tên." write="Từng phần.">${parts}</Anatomy>`)).toContain(
      "Bạn viết: Từng phần.\n\nComponent tự dựng: Mũi tên.",
    );
    fixture?.remove();
    expect(vietnamese('<Props pick="Accordion: type, collapsible" />')).toContain(
      '| `collapsible` (khi type là "single") | `boolean` | `false` |',
    );
    fixture?.remove();
    expect(vietnamese('<Reference description="Mọi export." />')).toContain("[Tra cứu API](/vi/api) — Mọi export.");
  });

  it("leads its links to the pages of its language, and those that name no page where they say", () => {
    const markdown = vietnamese(
      [
        "[Bắt đầu](/guides/first#install), [mục này](#parts), [Radix](https://radix-ui.com) và [nhóm][layout].",
        "[layout]: /components/layout",
        '<PageLink href="/api/accordion" label="Accordion trong tab API" />',
        "<SectionIndex />",
      ].join("\n\n"),
      {
        pages: [{ frontmatter: { description: "Một phần.", title: "Phần" }, url: "/components/layout/accordion/part" }],
      },
    );

    expect(markdown).toContain(
      "[Bắt đầu](/vi/guides/first#install), [mục này](#parts), [Radix](https://radix-ui.com) và [nhóm][layout].",
    );
    expect(markdown).toContain("[layout]: /vi/components/layout");
    expect(markdown).toContain("[Accordion trong tab API](/vi/api/accordion)");
    expect(markdown).toContain("[Phần](/vi/components/layout/accordion/part) — Một phần.");
  });
});

describe("buildLlmsTxt", () => {
  it("links the Markdown of every page, the home page's under its own name", () => {
    const pages = [
      { frontmatter: { description: "What it is.", title: "Home" }, language: "en", slug: "" },
      { frontmatter: { description: "How to start.", title: "First" }, language: "en", slug: "guides/first" },
    ];

    expect(
      buildLlmsTxt({
        description: "UI components.",
        pages,
        siteUrl: "https://ui.example",
        title: "@codefast/ui",
        words: ENGLISH.markdown,
      }),
    ).toBe(
      [
        "# @codefast/ui",
        "",
        "> UI components.",
        "",
        "## Pages",
        "",
        "- [Home](https://ui.example/index.md): What it is.",
        "- [First](https://ui.example/guides/first.md): How to start.",
        "",
      ].join("\n"),
    );
  });

  it("links a page of another language in it, and in English where it has no translation yet", () => {
    const pages = [
      { frontmatter: { description: "Giới thiệu.", title: "Trang chủ" }, language: "vi", slug: "" },
      { frontmatter: { description: "How to start.", title: "First" }, language: "en", slug: "guides/first" },
    ];

    expect(
      buildLlmsTxt({
        description: "Các component.",
        pages,
        siteUrl: "https://ui.example",
        title: "ui",
        words: VIETNAMESE.markdown,
      }),
    ).toBe(
      [
        "# ui",
        "",
        "> Các component.",
        "",
        "## Các trang",
        "",
        "- [Trang chủ](https://ui.example/vi/index.md): Giới thiệu.",
        "- [First](https://ui.example/guides/first.md): How to start.",
        "",
      ].join("\n"),
    );
  });
});
