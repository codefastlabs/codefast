import { cleanup, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { createElement } from "react";

import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { docsComponents } from "#tags/docs-components";

/** A table as a compiled page draws it, with the marks that the compiler gave it. */
function table(marks: Readonly<Record<`data-${string}`, string>> = {}): JSX.Element {
  return createElement(
    docsComponents.table ?? "table",
    marks,
    <tbody>
      <tr>
        <td>A value</td>
      </tr>
    </tbody>,
  );
}

afterEach(() => {
  cleanup();
});

describe("docsComponents", () => {
  it("names a table of keys, in the language of the page", () => {
    render(table({ "data-keys": "" }));
    expect(screen.getByRole("table", { name: "Keyboard" })).toBeDefined();
    cleanup();

    render(<MessagesContext value={vietnamese}>{table({ "data-keys": "" })}</MessagesContext>);
    expect(screen.getByRole("table", { name: "Bàn phím" })).toBeDefined();
  });

  it("gives another table no name that would say nothing of it", () => {
    render(table());

    expect(screen.getByRole("table").querySelector("caption")).toBeNull();
  });
});
