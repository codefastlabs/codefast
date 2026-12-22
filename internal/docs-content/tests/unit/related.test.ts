import type { Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { VFile } from "vfile";

import { literalProps } from "#literal-props";
import { relatedPages, remarkRelated } from "#related";

function related(body: string): { readonly file: VFile; readonly tag: MdxJsxFlowElement; readonly tree: Root } {
  const file = new VFile({ path: "docs/index.mdx", value: `<Related>\n\n${body}\n\n</Related>\n` });
  const tree: Root = unified().use(remarkParse).use(remarkMdx).parse(file);
  const [tag] = tree.children;

  if (tag?.type !== "mdxJsxFlowElement") {
    throw new Error("expected one tag");
  }

  return { file, tag, tree };
}

const LIST =
  "- [Native select](/components/form/native-select), for phones.\n- [Input](/components/form/input) and [Radio group](/components/form/radio-group), for a few options.";

describe("relatedPages", () => {
  it("reads every link of the list, in order, with the component's first demo", () => {
    expect(relatedPages(related(LIST).tag)).toEqual([
      { demo: "native-select-demo", href: "/components/form/native-select", title: "Native select" },
      { demo: "input-demo", href: "/components/form/input", title: "Input" },
      { demo: "radio-group-demo", href: "/components/form/radio-group", title: "Radio group" },
    ]);
  });
});

describe("remarkRelated", () => {
  it("swaps the list for the pages it links", () => {
    const { file, tag, tree } = related(LIST);

    remarkRelated({ demoNames: new Set(["native-select-demo", "input-demo", "radio-group-demo"]) })(tree, file);

    expect(tag.children).toEqual([]);
    expect(tag.attributes.map((attribute) => attribute.type === "mdxJsxAttribute" && attribute.name)).toEqual([
      "pages",
    ]);
    // The compiler's own prop is an array, which no page may write.
    expect(literalProps(tag)).toEqual({});
  });

  it("fails on a list with no link, and on a component with no first demo", () => {
    const empty = related("- Nothing.");
    const missing = related("- [Select](/components/form/select)");

    expect(() => {
      remarkRelated({ demoNames: new Set() })(empty.tree, empty.file);
    }).toThrow("<Related> links no component");
    expect(() => {
      remarkRelated({ demoNames: new Set() })(missing.tree, missing.file);
    }).toThrow('<Related> links /components/form/select, which has no "select-demo"');
  });
});
