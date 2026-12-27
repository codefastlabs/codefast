import type { List, Root, Table } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { VFile } from "vfile";

import { remarkKeyTables } from "#key-tables";
import { IN_BOTH } from "#tests/support/words";

function parse(body: string, page = "en/index.mdx"): Root {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(body);

  remarkKeyTables({ docsDir: "/docs", languages: IN_BOTH })(tree, new VFile({ path: `/docs/${page}` }));

  return tree;
}

function tableOf(tree: Root): Table {
  const table = tree.children.find((node) => node.type === "table");

  if (table === undefined) {
    throw new Error("expected a table");
  }

  return table;
}

describe("remarkKeyTables", () => {
  it("draws the first column's code spans as keys and marks the notes after the table", () => {
    const tree = parse(
      "| Key | Action |\n| - | - |\n| `Home` `End` | Sets `value`. |\n| Typing | Jumps. |\n\n- A note.\n",
    );
    const table = tableOf(tree);
    const cells = table.children[1]?.children.map((cell) =>
      cell.children.filter((node) => node.type === "inlineCode").map((node) => node.data?.hName),
    );
    const notes = tree.children.find((node): node is List => node.type === "list");

    expect(cells).toEqual([["kbd", "kbd"], [undefined]]);
    expect(table.data?.hProperties).toEqual({ "data-keys": "" });
    expect(notes?.data?.hProperties).toEqual({ "data-notes": "" });
  });

  it("knows the heading of a table of keys in the language of the page", () => {
    const translated = "| Phím | Tác dụng |\n| - | - |\n| `Home` | Về đầu. |\n";

    expect(tableOf(parse(translated, "vi/index.mdx")).data?.hProperties).toEqual({ "data-keys": "" });
    expect(tableOf(parse(translated)).data).toBeUndefined();
  });

  it("leaves any other table, and the list after it, as written", () => {
    const tree = parse("| Prop | Type |\n| - | - |\n| `size` | `string` |\n\n- A note.\n");

    expect(tree.children.every((node) => node.data === undefined)).toBe(true);
    expect(tableOf(tree).children[1]?.children[0]?.children[0]?.data).toBeUndefined();
  });
});
