import { VFile } from "vfile";

import { collectHeadings } from "#headings";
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
});
