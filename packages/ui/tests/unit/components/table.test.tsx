import { render, screen } from "@testing-library/react";

import { Table, TableBody, TableCell, TableRow } from "#components/table";
import { stubLayout } from "#tests/unit/support/layout";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("table", () => {
  test.each([
    ["a Tab stop when the table is wider", 900, "0"],
    ["no Tab stop when the table fits", 100, null],
  ])("is in a box that is %s", (_, scrollWidth, tabIndex) => {
    const layout = stubLayout({ scrollWidth });

    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>eu-west-1</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    layout.report();

    expect(screen.getByRole("table").parentElement?.getAttribute("tabindex")).toBe(tabIndex);
  });

  test("stays behind the focus ring of its box, also with a header that stays", async () => {
    await addStylesheet();
    render(<Table />);

    const table = screen.getByRole("table");
    const { position, zIndex } = getComputedStyle(table);

    // An outline is drawn after what is behind its box, and before what is over it.
    expect({ position, zIndex }).toEqual({ position: "relative", zIndex: "-1" });
    expect(getComputedStyle(table.parentElement!).isolation).toBe("isolate");
  });
});
