import { act, render, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { createRef, useState } from "react";
import type { Mock } from "vitest";

import type { CommandProps } from "#components/command";
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "#components/command";
import { createDomRect } from "#tests/unit/support/dom-rect";
import { stubLayout } from "#tests/unit/support/layout";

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

const LONG_LIST = Array.from({ length: 20 }, (_, index) => `Item ${String(index + 1)}`);

/** The commands of the first example on the Command page. */
function Commands(props: CommandProps): JSX.Element {
  return (
    <Command label="Commands" {...props}>
      <CommandInput />
      <CommandList>
        <CommandGroup heading="Suggestions">
          <CommandItem>Calendar</CommandItem>
          <CommandItem>Search emoji</CommandItem>
          <CommandItem disabled>Calculator</CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Settings">
          <CommandItem>Profile</CommandItem>
          <CommandItem>Billing</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

interface OwnRowsProps extends CommandProps {
  disabledRow?: string;
  rows: ReadonlyArray<string>;
}

/** A list whose app says which rows it has, as one that asks a server does. */
function OwnRows({ disabledRow, rows, ...props }: OwnRowsProps): JSX.Element {
  return (
    <Command label="Commands" shouldFilter={false} {...props}>
      <CommandInput />
      <CommandList>
        <CommandGroup heading="Results">
          {rows.map((row) => (
            <CommandItem key={row} disabled={row === disabledRow}>
              {row}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

function highlighted(): Element | null {
  return document.querySelector('[role="option"][aria-selected="true"]');
}

/** The item a screen reader is told about while the focus is in the input. */
function pointedAt(): Element | null {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");

  return id === null ? null : document.getElementById(id);
}

/** Stands in for the `scrollIntoView` that jsdom does not have, which may move the page, and lists who asks for it. */
function stubScrollIntoView(): Array<string> {
  const asked: Array<string> = [];

  Element.prototype.scrollIntoView = function scrollIntoView() {
    asked.push(this.textContent);
  };
  onTestFinished(() => {
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  return asked;
}

/** Lays the list out in a box 100px tall, with a heading and rows of 30px that follow its `scrollTop`. */
function stubRows({ scale = 1 }: { scale?: number } = {}): void {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function getBoundingClientRect(
    this: Element,
  ) {
    const list = this.closest('[role="listbox"]');
    const rows = [...(list?.querySelectorAll('[role="option"], [cmdk-group-heading]') ?? [])];
    const index = rows.indexOf(this);

    // What holds the rows is as tall as the rows are, so only the list scrolls.
    return this === list
      ? createDomRect(0, 100 * scale)
      : index === -1
        ? createDomRect(-1000, 5000)
        : createDomRect((index * 30 - (list?.scrollTop ?? 0)) * scale, 30 * scale);
  });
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

  test("keeps the line between groups from screen readers, since a listbox may not own a separator", () => {
    stubLayout();

    const { container } = render(<Commands />);

    expect(container.querySelector('[data-slot="command-separator"]')).toBeInTheDocument();
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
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

  describe("Enter", () => {
    /** Puts the focus on a control of the app's own, which says "Own", in a `Command` with two items. */
    function renderWithControl(control: JSX.Element, props: CommandProps = {}): Mock<(value: string) => void> {
      const onSelect = vi.fn<(value: string) => void>();

      stubLayout();
      stubScrollIntoView();
      render(
        <Command label="Commands" {...props}>
          <CommandInput />
          {control}
          <CommandList>
            <CommandItem onSelect={onSelect}>Calendar</CommandItem>
            <CommandItem onSelect={onSelect}>Profile</CommandItem>
          </CommandList>
        </Command>,
      );
      act(() => {
        screen.getByLabelText("Own").focus();
      });

      return onSelect;
    }

    test.each<[string, JSX.Element]>([
      ["button", <button key="button" aria-label="Own" type="button" />],
      ["link", <a key="link" aria-label="Own" href="#own" />],
      ["submit input", <input key="input" aria-label="Own" type="submit" />],
    ])("presses a %s that has the focus, and picks no item", async (_, control) => {
      const onPress = vi.fn();
      const onSelect = renderWithControl(control);

      screen.getByLabelText("Own").addEventListener("click", onPress);
      await userEvent.keyboard("{Enter}");

      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onSelect).not.toHaveBeenCalled();
    });

    test("in the field picks the item that the arrow keys highlighted from a button", async () => {
      const onSelect = renderWithControl(<button aria-label="Own" type="button" />);

      await userEvent.keyboard("{ArrowDown}");
      expect(highlighted()).toHaveTextContent("Profile");

      await userEvent.type(screen.getByRole("combobox"), "{Enter}");
      expect(onSelect.mock.calls).toEqual([["Profile"]]);
    });

    test("in a field of the app's own picks the highlighted item", async () => {
      const onSelect = renderWithControl(<input aria-label="Own" />);

      await userEvent.keyboard("{Enter}");

      expect(onSelect.mock.calls).toEqual([["Calendar"]]);
    });

    test("held down picks an item once", async () => {
      const onSelect = renderWithControl(<input aria-label="Own" />);

      await userEvent.keyboard("{Enter>3/}");

      expect(onSelect.mock.calls).toEqual([["Calendar"]]);
    });

    test("does nothing when the app prevents the key", async () => {
      const onPress = vi.fn();
      const onSelect = renderWithControl(<button aria-label="Own" type="button" onClick={onPress} />, {
        onKeyDown: (event) => {
          event.preventDefault();
        },
      });

      await userEvent.keyboard("{Enter}");

      expect(onPress).not.toHaveBeenCalled();
      expect(onSelect).not.toHaveBeenCalled();
    });
  });

  describe("the highlighted item", () => {
    test("is the one the input points at, from the start and after each letter", async () => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();
      render(<Commands />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Calendar");
      expect(pointedAt()).toBe(highlighted());

      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(highlighted()).toHaveTextContent("Profile");
      expect(pointedAt()).toBe(highlighted());

      await user.keyboard("i");
      expect(highlighted()).toHaveTextContent("Search emoji");
      expect(pointedAt()).toBe(highlighted());

      await user.keyboard("l");
      expect(highlighted()).toHaveTextContent("Profile");
      expect(pointedAt()).toBe(highlighted());
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-activedescendant", highlighted()?.id);

      await user.keyboard("zz");
      expect(highlighted()).toBeNull();
      expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-activedescendant");
    });

    test("does not move the page as the list mounts or as one types, and does for the arrow keys", async () => {
      const user = userEvent.setup();
      const asked = stubScrollIntoView();

      stubLayout();
      render(<Commands />);
      await user.click(screen.getByRole("combobox"));
      expect(highlighted()).toHaveTextContent("Calendar");
      expect(asked).toEqual([]);

      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(asked).toEqual(["Search emoji", "Settings", "Profile"]);

      await user.keyboard("i");
      expect(highlighted()).toHaveTextContent("Search emoji");
      expect(asked).toHaveLength(3);
    });

    test("is in view in its list: at the start, after a key, and after each letter", async () => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();
      stubRows();
      render(<OwnRows defaultValue="Item 9" rows={LONG_LIST} />);
      await act(async () => {});

      const list = screen.getByRole("listbox");

      // The heading and nine rows end at 300px, and the box is 100px tall.
      expect(highlighted()).toHaveTextContent("Item 9");
      expect(list.scrollTop).toBe(200);

      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{End}");
      expect(highlighted()).toHaveTextContent("Item 20");
      expect(list.scrollTop).toBe(530);

      await user.keyboard("i");
      expect(highlighted()).toHaveTextContent("Item 1");
      expect(list.scrollTop).toBe(0);

      // A paste has no key of its own, and this one changes nothing in the list.
      list.scrollTop = 45;
      await user.paste("t");
      expect(list.scrollTop).toBe(0);
    });

    test("is in view in a list that is drawn smaller than it is, as one in a popover that opens", async () => {
      stubLayout();
      stubScrollIntoView();
      stubRows({ scale: 0.5 });
      render(<OwnRows defaultValue="Item 9" rows={LONG_LIST} />);
      await act(async () => {});

      expect(screen.getByRole("listbox").scrollTop).toBe(200);
    });

    test("keeps clear of the list's edges by its scroll padding", async () => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();
      stubRows();
      vi.spyOn(globalThis, "getComputedStyle").mockReturnValue(
        Object.assign(document.createElement("i").style, { scrollPaddingBottom: "4px", scrollPaddingTop: "4px" }),
      );
      render(<OwnRows defaultValue="Item 9" rows={LONG_LIST} />);
      await act(async () => {});

      const list = screen.getByRole("listbox");

      expect(list.scrollTop).toBe(204);

      list.scrollTop = 500;
      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowUp}");
      expect(list.scrollTop).toBe(236);
    });

    test("stays where it is under the pointer that highlighted it", async () => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();
      stubRows();
      render(<OwnRows rows={LONG_LIST} />);
      await act(async () => {});

      const list = screen.getByRole("listbox");

      list.scrollTop = 45;
      await user.hover(screen.getByRole("option", { name: "Item 1" }));
      await user.hover(screen.getByRole("option", { name: "Item 4" }));
      expect(pointedAt()).toHaveTextContent("Item 4");
      expect(list.scrollTop).toBe(45);
    });

    test("goes to the first row when the app takes away the one that had it", async () => {
      stubLayout();
      stubScrollIntoView();
      stubRows();

      const { rerender } = render(<OwnRows rows={LONG_LIST} />);

      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Item 1");

      screen.getByRole("listbox").scrollTop = 45;
      rerender(<OwnRows rows={["Item 12", "Item 13"]} />);
      await waitFor(() => {
        expect(highlighted()).toHaveTextContent("Item 12");
      });
      expect(pointedAt()).toBe(highlighted());
      expect(screen.getByRole("listbox").scrollTop).toBe(0);

      rerender(<OwnRows rows={[]} />);
      expect(highlighted()).toBeNull();

      rerender(<OwnRows rows={["Item 7", "Item 8"]} />);
      await waitFor(() => {
        expect(highlighted()).toHaveTextContent("Item 7");
      });
    });

    test("goes there each time, past a disabled row, and moves with the keys after", async () => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();

      const { rerender } = render(<OwnRows rows={LONG_LIST} />);

      await act(async () => {});
      rerender(<OwnRows disabledRow="Item 12" rows={["Item 12", "Item 13", "Item 14", "Item 15", "Item 16"]} />);
      await waitFor(() => {
        expect(highlighted()).toHaveTextContent("Item 13");
      });

      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowDown}");
      expect(highlighted()).toHaveTextContent("Item 14");

      rerender(<OwnRows disabledRow="Item 12" rows={["Item 12", "Item 13"]} />);
      await waitFor(() => {
        expect(highlighted()).toHaveTextContent("Item 13");
      });
    });

    test.each([
      { name: "after an empty list", old: [] },
      { name: "in place of the old rows", old: undefined },
    ])("is the first result of a search that comes late, $name", async ({ old }) => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();

      const { rerender } = render(<OwnRows defaultValue="Home" rows={["Home", "Guides", "API"]} />);

      await user.click(screen.getByRole("combobox"));
      await user.keyboard("{ArrowDown}");
      await user.paste("scope");
      expect(highlighted()).toHaveTextContent("Home");

      if (old) {
        rerender(<OwnRows defaultValue="Home" rows={old} />);
        await act(async () => {});
      }

      rerender(<OwnRows defaultValue="Home" rows={["Scopes", "Guides", "Home"]} />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Scopes");
      expect(pointedAt()).toBe(highlighted());

      // The best result of all may come last.
      rerender(<OwnRows defaultValue="Home" rows={["Choosing a scope", "Scopes", "Guides", "Home"]} />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Choosing a scope");

      await user.clear(screen.getByRole("combobox"));
      rerender(<OwnRows defaultValue="Home" rows={["Home", "Guides", "API", "Choosing a scope"]} />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Home");
    });

    test.each([
      { name: "a key", move: (user: UserEvent) => user.keyboard("{ArrowDown}") },
      { name: "the pointer", move: (user: UserEvent) => user.hover(screen.getByRole("option", { name: "Bindings" })) },
    ])("stays with the item that $name moved it to as more results come", async ({ move }) => {
      const user = userEvent.setup();

      stubLayout();
      stubScrollIntoView();

      const { rerender } = render(<OwnRows rows={["Scopes", "Bindings"]} />);

      await user.click(screen.getByRole("combobox"));
      await user.keyboard("s");
      await move(user);
      expect(highlighted()).toHaveTextContent("Bindings");

      rerender(<OwnRows rows={["Choosing a scope", "Scopes", "Bindings"]} />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Bindings");
      expect(pointedAt()).toBe(highlighted());
    });

    test("is left to an app that holds `value`, and to a `defaultValue` that no item has", async () => {
      const onValueChange = vi.fn();

      stubLayout();
      stubScrollIntoView();

      const { rerender, unmount } = render(<OwnRows rows={LONG_LIST} value="Item 3" onValueChange={onValueChange} />);

      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Item 3");

      rerender(<OwnRows rows={["Item 12", "Item 13"]} value="Item 3" onValueChange={onValueChange} />);
      await act(async () => {});
      expect(highlighted()).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();

      await userEvent.type(screen.getByRole("combobox"), "i");
      expect(onValueChange.mock.calls).toEqual([["Item 12"]]);
      rerender(<OwnRows rows={["Item 11", "Item 12"]} value="Item 12" onValueChange={onValueChange} />);
      await act(async () => {});
      expect(highlighted()).toHaveTextContent("Item 12");
      expect(pointedAt()).toBe(highlighted());
      expect(onValueChange).toHaveBeenCalledTimes(1);
      unmount();

      render(<OwnRows defaultValue="-" rows={LONG_LIST} />);
      await act(async () => {});
      expect(highlighted()).toBeNull();
    });
  });

  test.each([{ defaultValue: "Item 1" }, { defaultValue: "-" }])(
    "lets an app scroll to an item or a heading itself, with $defaultValue highlighted",
    async ({ defaultValue }) => {
      const asked = stubScrollIntoView();

      stubLayout();
      render(<OwnRows defaultValue={defaultValue} rows={LONG_LIST} />);
      await act(async () => {});
      screen.getByRole("option", { name: "Item 9" }).scrollIntoView();
      screen.getByText("Results").scrollIntoView();

      expect(asked).toEqual(["Item 9", "Results"]);
    },
  );

  test("moves the page for the first key too, when nothing is highlighted before it", async () => {
    const user = userEvent.setup();
    const asked = stubScrollIntoView();

    stubLayout();
    render(<OwnRows defaultValue="-" rows={LONG_LIST} />);
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("{ArrowDown}");

    expect(asked).toEqual(["Results", "Item 1"]);
  });

  test("points the input at nothing once its list is gone", async () => {
    const user = userEvent.setup();

    function Closing(): JSX.Element {
      const [isOpen, setIsOpen] = useState(true);

      return (
        <Command>
          <CommandInput />
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
            }}
          >
            Close
          </button>
          {isOpen ? (
            <CommandList>
              <CommandItem>Calendar</CommandItem>
            </CommandList>
          ) : null}
        </Command>
      );
    }

    stubLayout();
    stubScrollIntoView();
    render(<Closing />);
    await act(async () => {});
    expect(pointedAt()).toHaveTextContent("Calendar");

    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-activedescendant");
  });

  test("gives the ref of a CommandList its element", () => {
    const ref = createRef<HTMLDivElement>();

    stubLayout();
    stubScrollIntoView();
    render(
      <Command>
        <CommandList ref={ref} />
      </Command>,
    );

    expect(ref.current).toBe(screen.getByRole("listbox"));
  });
});
