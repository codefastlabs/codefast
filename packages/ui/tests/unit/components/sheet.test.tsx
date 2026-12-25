import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Sheet, SheetBody, SheetContent, SheetDescription, SheetTitle } from "#components/sheet";
import { stubLayout } from "#tests/unit/support/layout";

describe("sheet", () => {
  test("names the built-in close button in English by default", () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow the list.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  test("takes the close button's name from closeLabel", () => {
    render(
      <Sheet open>
        <SheetContent closeLabel="Đóng">
          <SheetTitle>Bộ lọc</SheetTitle>
          <SheetDescription>Thu hẹp danh sách.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByRole("button", { name: "Đóng" })).toBeInTheDocument();
  });

  test("takes Tab to a body whose text is taller than its box", async () => {
    const layout = stubLayout({ scrollHeight: 900 });
    const user = userEvent.setup();

    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>What changed</SheetTitle>
          <SheetDescription>Every release of this year.</SheetDescription>
          <SheetBody>Faster search.</SheetBody>
        </SheetContent>
      </Sheet>,
    );
    layout.report();

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();

    await user.tab();

    expect(screen.getByText("Faster search.")).toHaveFocus();
  });
});
