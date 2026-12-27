import type { Root } from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { VFile } from "vfile";

import { literalProps } from "#literal-props";
import { relatedPages, remarkRelated } from "#related";

function related(body: string): { readonly file: VFile; readonly tag: MdxJsxFlowElement; readonly tree: Root } {
  const file = new VFile({ path: "docs/en/index.mdx", value: `<Related>\n\n${body}\n\n</Related>\n` });
  const tree: Root = unified().use(remarkParse).use(remarkMdx).parse(file);
  const [tag] = tree.children;

  if (tag?.type !== "mdxJsxFlowElement") {
    throw new Error("expected one tag");
  }

  return { file, tag, tree };
}

const LIST =
  "- [Native select](/components/form/native-select), for the native\n  picker on phones.\n- [Radio group](/components/form/radio-group), `value` picked from a few options.";

describe("relatedPages", () => {
  it("reads every link of the list, in order, with the component's first demo and its reason as a sentence", () => {
    expect(relatedPages(related(LIST).tag)).toEqual([
      {
        demo: "native-select-demo",
        href: "/components/form/native-select",
        reason: "For the native picker on phones.",
        title: "Native select",
      },
      {
        demo: "radio-group-demo",
        href: "/components/form/radio-group",
        reason: "`value` picked from a few options.",
        title: "Radio group",
      },
    ]);
  });
});

describe("remarkRelated", () => {
  it("swaps the list for the pages it links", () => {
    const { file, tag, tree } = related(LIST);

    remarkRelated({ demoNames: new Set(["native-select-demo", "radio-group-demo"]) })(tree, file);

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

  it.each([
    ["nothing after the link", "- [Select](/components/form/select)"],
    [
      "a second link on its line",
      "- [Select](/components/form/select) and [Input](/components/form/input), for a form.",
    ],
    ["a link in bold", "- **[Select](/components/form/select)**, for a long list."],
    ["a comma with no words", "- [Select](/components/form/select), "],
    ["a reason that is not after a comma", "- [Select](/components/form/select): for a long list."],
  ])("fails on a link without its reason: %s", (_case, list) => {
    const { file, tree } = related(list);

    expect(() => {
      remarkRelated({ demoNames: new Set(["input-demo", "select-demo"]) })(tree, file);
    }).toThrow("<Related> gives no reason to open /components/form/select");
  });
});
