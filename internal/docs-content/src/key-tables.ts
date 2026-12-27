import type { Root } from "mdast";
import { toString as mdastToString } from "mdast-util-to-string";
import { visit } from "unist-util-visit";
import type { VFile } from "vfile";

import type { DocsPlaces } from "#language";
import { pagePlace } from "#language";

/**
 * Marks each table whose first column is headed "Key", in the page's language: the code spans of that column become
 * `kbd` elements, the table gets `data-keys`, and a list right after it `data-notes`.
 *
 * @remarks
 * A page writes each key as a code span, which is also how its Markdown twin prints it.
 *
 * @since 0.0.1
 */
export function remarkKeyTables(places: DocsPlaces) {
  return (tree: Root, file: VFile): void => {
    const { words } = pagePlace(file.path, places);

    visit(tree, "table", (table, index, parent) => {
      const [head, ...rows] = table.children;
      const title = head?.children[0];

      if (title === undefined || mdastToString(title) !== words.key) {
        return;
      }

      table.data = { ...table.data, hProperties: { "data-keys": "" } };

      for (const row of rows) {
        for (const content of row.children[0]?.children ?? []) {
          if (content.type === "inlineCode") {
            content.data = { ...content.data, hName: "kbd" };
          }
        }
      }

      const next = index === undefined ? undefined : parent?.children[index + 1];

      if (next?.type === "list") {
        next.data = { ...next.data, hProperties: { "data-notes": "" } };
      }
    });
  };
}
