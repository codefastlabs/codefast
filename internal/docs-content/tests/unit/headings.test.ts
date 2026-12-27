import { VFile } from "vfile";

import { collectHeadings, headingId, setHeadingId } from "#headings";
import { parseSource } from "#parse-page";

describe("collectHeadings", () => {
  it("gives each heading the id GitHub would, and lists those of the second and third level", () => {
    const tree = parseSource(new VFile("## What's new?\n\n### With `size`\n\n## What's new?\n\n#### Too deep\n"));

    expect(collectHeadings(tree)).toEqual([
      { depth: 2, id: "whats-new", title: "What's new?" },
      { depth: 3, id: "with-size", title: "With size" },
      { depth: 2, id: "whats-new-1", title: "What's new?" },
    ]);
    expect(tree.children.map((node) => node.data)).toEqual(
      ["whats-new", "with-size", "whats-new-1", "too-deep"].map((id) => ({ hProperties: { id } })),
    );
  });

  it("gives a section the id of its title, numbered with the page's headings and kept out of the list", () => {
    const tree = parseSource(new VFile('## Releases\n\n<Section title="Releases">\n\n### Older\n\n</Section>\n'));

    expect(collectHeadings(tree).map((entry) => entry.id)).toEqual(["releases", "older"]);
    expect(tree.children.flatMap((node) => (node.type === "mdxJsxFlowElement" ? [headingId(node)] : []))).toEqual([
      "releases-1",
    ]);
  });

  it("keeps the id a heading already has", () => {
    const tree = parseSource(new VFile("## Có gì mới?\n"));

    for (const node of tree.children) {
      if (node.type === "heading") {
        setHeadingId(node, "whats-new");
      }
    }

    expect(collectHeadings(tree)).toEqual([{ depth: 2, id: "whats-new", title: "Có gì mới?" }]);
  });
});
