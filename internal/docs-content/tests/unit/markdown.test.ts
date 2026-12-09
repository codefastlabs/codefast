import path from "node:path";

import { pageToMarkdown } from "#markdown";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, page, writeDocsFixture } from "#tests/support/docs-fixture";

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

function markdownOf(body: string): string {
  fixture = writeDocsFixture({ "demos/button-demo.tsx": BUTTON_DEMO, "index.mdx": page("Home", body) });

  return pageToMarkdown(
    { file: path.join(fixture.docsDir, "index.mdx"), url: "/" },
    { demosDir: path.join(fixture.docsDir, "demos") },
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
});
