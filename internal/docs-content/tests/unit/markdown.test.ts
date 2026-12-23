import path from "node:path";

import { pageToMarkdown } from "#markdown";
import type { PageToMarkdownOptions } from "#markdown";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, page, writeDocsFixture } from "#tests/support/docs-fixture";

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

function markdownOf(body: string, options: Pick<PageToMarkdownOptions, "installPackages" | "reference"> = {}): string {
  fixture = writeDocsFixture({ "demos/button-demo.tsx": BUTTON_DEMO, "index.mdx": page("Home", body) });

  return pageToMarkdown(
    { file: path.join(fixture.docsDir, "index.mdx"), url: "/" },
    { demosDir: path.join(fixture.docsDir, "demos"), ...options },
  );
}

describe("pageToMarkdown", () => {
  it("reads props written as expressions the way the guard does", () => {
    const markdown = markdownOf(
      [
        "<Callout type={'tip'} title={'Hi'}>\n  Inside.\n</Callout>",
        '<ComponentPreview name={"button-demo"} />',
        "<InstallCommand package={'@codefast/ui'} dev={true} />",
      ].join("\n\n"),
    );

    expect(markdown).toContain("> [!TIP]\n>\n> **Hi**\n>\n> Inside.");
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
    const markdown = markdownOf('<InstallCommand package="@codefast/ui" />', {
      installPackages: (name, dev) => (dev ? [name] : [name, "@codefast/theme"]),
    });

    expect(markdown).toContain("```bash\npnpm add @codefast/ui @codefast/theme\n```");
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

  it("writes a home page's sections as headings and drops the tags that only draw package data", () => {
    const markdown = markdownOf(
      [
        '<Hero>\n  <Action href="/guides" label="Get started" />\n  <Requirements />\n</Hero>',
        '<Section title="Packages">\n  Install only what you need.\n\n  <PackageGrid />\n</Section>',
        '<FeatureGrid variant="list">\n  <Feature title="Tokens" description="Bind a `token` once." />\n  <Feature eyebrow="Then" title="Resolve" description="Get it." />\n</FeatureGrid>',
        "<ConsentFigure />",
      ].join("\n\n"),
    );

    expect(markdown).toContain("[Get started](/guides)");
    expect(markdown).toContain("## Packages\n\nInstall only what you need.");
    expect(markdown).toContain("- **Tokens** — Bind a `token` once.");
    expect(markdown).toContain("- Then: **Resolve** — Get it.");
    expect(markdown).not.toContain("ConsentFigure");
    expect(markdown).not.toContain("PackageGrid");
    expect(markdown).not.toContain("Requirements");
  });

  it("writes each file of an example on its own page as its own fence, naming the path when there are several", () => {
    fixture = writeDocsFixture({
      "examples/01-one/main.ts": "const one = 1;\n",
      "examples/01-one/output.txt": "one\n",
      "examples/02-layers/composition/bootstrap.ts": "export {};\n",
      "examples/02-layers/main.ts": 'import "./composition/bootstrap";\n',
      "examples/02-layers/output.txt": "booted\n",
      "01-one.mdx": page("One", '<Example name="01-one" />'),
      "02-layers.mdx": page("Layers", '<Example name="02-layers" />'),
    });

    const options = {
      demosDir: path.join(fixture.docsDir, "demos"),
      examplesDir: path.join(fixture.docsDir, "examples"),
    };
    const one = pageToMarkdown(
      { file: path.join(fixture.docsDir, "01-one.mdx"), url: "/examples/basics/01-one" },
      options,
    );
    const layers = pageToMarkdown(
      { file: path.join(fixture.docsDir, "02-layers.mdx"), url: "/examples/basics/02-layers" },
      options,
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
      "index.mdx": page("Home", '<Example name="02-layers" />'),
    });

    const markdown = pageToMarkdown(
      { file: path.join(fixture.docsDir, "index.mdx"), url: "/guides/how-to/layers" },
      { demosDir: path.join(fixture.docsDir, "demos"), examplesDir: path.join(fixture.docsDir, "examples") },
    );

    expect(markdown).toContain('```ts\nimport "./composition/bootstrap";\n```');
    expect(markdown).not.toContain("bootstrap.ts");
    expect(markdown).not.toContain("booted");
  });
});
