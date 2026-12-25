import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { useState } from "react";

import { Command, CommandDialog, CommandInput } from "#components/command";

function OpenedByButton(): JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button">Before</button>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Search
      </button>
      <CommandDialog open={open} title="Commands" onOpenChange={setOpen}>
        <Command>
          <CommandInput placeholder="Type a command" />
        </Command>
      </CommandDialog>
    </>
  );
}

describe("command", () => {
  test("returns focus to the control that opened the dialog", async () => {
    const user = userEvent.setup();

    render(<OpenedByButton />);

    const opener = screen.getByRole("button", { name: "Search" });

    await user.click(opener);
    expect(screen.getByPlaceholderText("Type a command")).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(opener).toHaveFocus();
    });
  });

  test("passes closeLabel to the dialog's close button", () => {
    render(
      <CommandDialog closeLabel="Đóng" description="Tìm một lệnh" open showCloseButton title="Bảng lệnh">
        <p>Bảng lệnh</p>
      </CommandDialog>,
    );

    expect(screen.getByRole("button", { name: "Đóng" })).toBeInTheDocument();
  });

  test("accepts an undefined className, as its host element does", () => {
    render(
      <CommandDialog className={undefined} open title="Commands">
        <p>List</p>
      </CommandDialog>,
    );

    expect(screen.getByRole("dialog", { name: "Commands" })).toBeInTheDocument();
  });

  test("keeps the title and description inside the dialog, so a closed one leaves no text in the page", () => {
    const { container, rerender } = render(
      <CommandDialog description="Find a command" open={false} title="Commands">
        <p>List</p>
      </CommandDialog>,
    );

    expect(container).toBeEmptyDOMElement();

    rerender(
      <CommandDialog description="Find a command" open title="Commands">
        <p>List</p>
      </CommandDialog>,
    );

    const dialog = screen.getByRole("dialog", { name: "Commands" });

    expect(dialog).toHaveAccessibleDescription("Find a command");
    expect(dialog).toContainElement(screen.getByText("Commands"));
    expect(dialog).toContainElement(screen.getByText("Find a command"));
  });
});
