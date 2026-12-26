import { cleanup, render, screen, within } from "@testing-library/react";

import { LISTED_ITEMS } from "#privacy-facts";
import { StoredItems } from "#tags/stored-items";

afterEach(() => {
  cleanup();
});

describe("StoredItems", () => {
  it("lists every cookie and key with where it is kept, how long and what for, then the page's note", () => {
    render(
      <StoredItems>
        <p>Google Analytics adds its own.</p>
      </StoredItems>,
    );

    const table = screen.getByRole("table", { name: "What the codefastlabs.com sites store in your browser" });
    const [, ...rows] = within(table).getAllByRole("row");

    expect(rows.map((row) => within(row).getAllByRole("cell").length)).toEqual(LISTED_ITEMS.map(() => 4));

    for (const [index, { lasts, name, purpose, where }] of LISTED_ITEMS.entries()) {
      // A cell also names its column, for the phone's layout that hides the header row.
      expect(rows[index]?.textContent).toBe(`${name}Where${where}Lasts${lasts}Purpose${purpose}`);
    }

    expect(
      table.compareDocumentPosition(screen.getByText("Google Analytics adds its own.")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
