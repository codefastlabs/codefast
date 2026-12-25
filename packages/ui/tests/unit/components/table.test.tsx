import { render, screen } from "@testing-library/react";

import { Table, TableBody, TableCell, TableRow } from "#components/table";
import { stubLayout } from "#tests/unit/support/layout";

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
});
