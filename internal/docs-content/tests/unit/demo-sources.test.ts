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
  fixture = writeDocsFixture({ "demos/button-demo.tsx": BUTTON_DEMO, "demos/card.ts": "export const card = 1;\n" });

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
  it("resolves a name to its component, or else to its module", () => {
    const dir = demosDir();

    expect(demoFile(dir, "button-demo")).toBe(path.join(dir, "button-demo.tsx"));
    expect(demoFile(dir, "card")).toBe(path.join(dir, "card.ts"));
  });
});

describe("remarkDemoSources", () => {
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
