import path from "node:path";

import type { Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { VFile } from "vfile";

import { demoFile, remarkDemoSources } from "#demo-sources";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, writeDocsFixture } from "#tests/support/docs-fixture";

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

function demosDir(): string {
  fixture = writeDocsFixture({
    "demos/button-demo.tsx": BUTTON_DEMO,
    "demos/app.jsonc": '// #region app\n{ "include": ["src"] }\n// #endregion\n',
    "demos/styles.css":
      '@import "tailwindcss";\n/* #region tokens */\n:root {\n  --radius: 1rem;\n}\n/* #endregion */\n',
    "demos/card.ts": "export const card = 1;\n",
    "demos/bed.ts": "// #region a b\nconst bed = 1;\n// #endregion\n// #region b\nbed;\n// #endregion\n",
  });

  return path.join(fixture.docsDir, "demos");
}

function compile(dir: string, body: string): MdxJsxFlowElement {
  const file = new VFile({ path: path.join(dir, "..", "index.mdx"), value: body });
  const tree: Root = unified().use(remarkParse).use(remarkMdx).parse(file);

  remarkDemoSources({ demosDir: dir, displayRoot: path.join(dir, "..") })(tree, file);

  const [element] = tree.children;

  if (element?.type !== "mdxJsxFlowElement") {
    throw new Error("expected one tag");
  }

  return element;
}

function attribute(element: MdxJsxFlowElement, name: string): unknown {
  return element.attributes.find((entry) => entry.type === "mdxJsxAttribute" && entry.name === name)?.value;
}

describe("demoFile", () => {
  it("resolves a name to its component, or else to its module, its config or its stylesheet", () => {
    const dir = demosDir();

    expect(demoFile(dir, "button-demo")).toBe(path.join(dir, "button-demo.tsx"));
    expect(demoFile(dir, "card")).toBe(path.join(dir, "card.ts"));
    expect(demoFile(dir, "app")).toBe(path.join(dir, "app.jsonc"));
    expect(demoFile(dir, "styles")).toBe(path.join(dir, "styles.css"));
  });
});

describe("remarkDemoSources", () => {
  it("fences a config as jsonc, a stylesheet as css and a component as tsx", () => {
    const dir = demosDir();
    const config = compile(dir, '<ComponentSource name="app" region="app" />');
    const stylesheet = compile(dir, '<ComponentSource name="styles" region="tokens" />');

    expect(config.children).toMatchObject([{ lang: "jsonc", value: '{ "include": ["src"] }' }]);
    expect(stylesheet.children).toMatchObject([{ lang: "css", value: ":root {\n  --radius: 1rem;\n}" }]);
    expect(compile(dir, '<ComponentSource name="button-demo" />').children).toMatchObject([{ lang: "tsx" }]);
  });

  it("gives a Demo the code and path of the file its source names", () => {
    const dir = demosDir();
    const element = compile(dir, '<Demo name="button-demo" source="card" />');

    expect(attribute(element, "code")).toBe("export const card = 1;");
    expect(attribute(element, "path")).toBe("demos/card.ts");
    expect(element.children).toEqual([{ lang: "tsx", meta: null, type: "code", value: "export const card = 1;" }]);
  });

  it("leaves a Demo that names no source as it is", () => {
    const element = compile(demosDir(), '<Demo name="button-demo" />');

    expect(element.attributes).toHaveLength(1);
    expect(element.children).toEqual([]);
  });
});

describe("remarkDemoSources with regions", () => {
  it("gives a ComponentSource with a region that region's code alone", () => {
    const element = compile(demosDir(), '<ComponentSource name="bed" region="b" />');

    expect(attribute(element, "code")).toBe("const bed = 1;\n\nbed;");
    expect(element.children).toEqual([{ lang: "tsx", meta: null, type: "code", value: "const bed = 1;\n\nbed;" }]);
  });

  it("gives a Demo its source without markers, then each region the source marks", () => {
    const element = compile(demosDir(), '<Demo name="button-demo" source="bed" />');
    const regions = element.attributes.find((entry) => entry.type === "mdxJsxAttribute" && entry.name === "regions");

    expect(attribute(element, "code")).toBe("const bed = 1;\nbed;");
    expect(typeof regions?.value === "object" ? regions.value?.value : undefined).toBe(
      JSON.stringify([
        { code: "const bed = 1;", name: "a" },
        { code: "const bed = 1;\n\nbed;", name: "b" },
      ]),
    );
    expect(element.children.map((child) => (child.type === "code" ? child.value : ""))).toEqual([
      "const bed = 1;\nbed;",
      "const bed = 1;",
      "const bed = 1;\n\nbed;",
    ]);
  });

  it("fails on a region the file does not mark", () => {
    expect(() => compile(demosDir(), '<ComponentSource name="bed" region="c" />')).toThrow(/no region "c"/);
  });

  it("gives a ComponentPreview the heading it sits under, and none before the first heading", () => {
    const dir = demosDir();
    const preview = '<ComponentPreview name="button-demo" />';
    const file = new VFile({
      path: path.join(dir, "..", "index.mdx"),
      value: `${preview}\n\n## Examples\n\n### With \`size\`\n\n${preview}\n`,
    });
    const tree: Root = unified().use(remarkParse).use(remarkMdx).parse(file);

    remarkDemoSources({ demosDir: dir, displayRoot: path.join(dir, "..") })(tree, file);

    const previews = tree.children.filter((child) => child.type === "mdxJsxFlowElement");

    expect(previews.map((element) => attribute(element, "heading"))).toEqual([undefined, "With size"]);
  });
});
