import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "#components/dialog";
import { stubLayout } from "#tests/unit/support/layout";

function OpenDialog({ closeLabel }: { readonly closeLabel?: string }): ReactNode {
  return (
    <Dialog open>
      <DialogContent {...(closeLabel === undefined ? {} : { closeLabel })}>
        <DialogTitle>Delete project</DialogTitle>
        <DialogDescription>This cannot be undone.</DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

describe("dialog", () => {
  test("names the built-in close button in English by default", () => {
    render(<OpenDialog />);

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  test("takes the close button's name from closeLabel", () => {
    render(<OpenDialog closeLabel="Đóng" />);

    expect(screen.getByRole("button", { name: "Đóng" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  test("labels the footer's close button with closeLabel", () => {
    render(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Delete project</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
          <DialogFooter closeLabel="Huỷ" showCloseButton />
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getByRole("button", { name: "Huỷ" })).toBeInTheDocument();
  });

  test("takes Tab to a body whose text is taller than its box", async () => {
    const layout = stubLayout({ scrollHeight: 900 });
    const user = userEvent.setup();

    render(
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>Read them to the end.</DialogDescription>
          <DialogBody>You keep the rights to what you upload.</DialogBody>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>,
    );
    layout.report();

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();

    await user.tab();

    expect(screen.getByText("You keep the rights to what you upload.")).toHaveFocus();
  });
});
