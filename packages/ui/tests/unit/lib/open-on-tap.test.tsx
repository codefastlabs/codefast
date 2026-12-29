import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, JSX } from "react";

import { Button } from "#components/button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "#components/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "#components/dropdown-menu";
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from "#components/menubar";
import { Select, SelectContent, SelectItem, SelectTrigger } from "#components/select";

type MenuButtonProps = Pick<ComponentProps<"button">, "disabled" | "onClick" | "onPointerDown" | "onPointerEnter">;

const DROPDOWN_CONTENT = (
  <DropdownMenuContent>
    <DropdownMenuItem>Rename</DropdownMenuItem>
  </DropdownMenuContent>
);

/** Each menu that a button opens, with the app's props on the button. */
const MENUS: ReadonlyArray<[string, (props: MenuButtonProps) => JSX.Element]> = [
  [
    "DropdownMenu",
    (props) => (
      <DropdownMenu>
        <DropdownMenuTrigger {...props}>Actions</DropdownMenuTrigger>
        {DROPDOWN_CONTENT}
      </DropdownMenu>
    ),
  ],
  [
    "DropdownMenu that is not modal",
    (props) => (
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger {...props}>Actions</DropdownMenuTrigger>
        {DROPDOWN_CONTENT}
      </DropdownMenu>
    ),
  ],
  [
    "DropdownMenu with a button of the app's own",
    (props) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button {...props}>Actions</Button>
        </DropdownMenuTrigger>
        {DROPDOWN_CONTENT}
      </DropdownMenu>
    ),
  ],
  [
    "Menubar",
    (props) => (
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger {...props}>Actions</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Rename</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    ),
  ],
];

function press(button: HTMLElement, pointerType: string): void {
  fireEvent.pointerDown(button, { pointerType });
}

/** What the browser sends for a finger that is lifted from where it came down. */
function lift(button: HTMLElement, pointerType: string): void {
  fireEvent.pointerUp(button, { pointerType });
  fireEvent.click(button);
}

describe.each(MENUS)("the button of a %s", (_name, Menu) => {
  function drawButton(props: MenuButtonProps = {}): HTMLElement {
    render(<Menu {...props} />);

    return screen.getByText("Actions");
  }

  test.each(["touch", "pen"])("opens the menu with the tap of a %s, not as it comes down", (pointerType) => {
    const button = drawButton();

    press(button, pointerType);

    expect(button).toHaveAttribute("aria-expanded", "false");

    lift(button, pointerType);

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test("leaves the menu shut for a finger that goes on to scroll the page", () => {
    const button = drawButton();

    press(button, "touch");
    fireEvent.pointerCancel(button, { pointerType: "touch" });

    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("opens the menu as a mouse comes down, and leaves it open when that is lifted", () => {
    const button = drawButton();

    press(button, "mouse");

    expect(button).toHaveAttribute("aria-expanded", "true");

    lift(button, "mouse");

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test("opens the menu with a `click` alone, as a screen reader can send it", () => {
    const button = drawButton();

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test("closes the menu as a mouse comes down, and leaves it shut when that is lifted", async () => {
    const button = drawButton();

    await userEvent.click(button);
    press(button, "mouse");

    expect(button).toHaveAttribute("aria-expanded", "false");

    lift(button, "mouse");

    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test.each(["touch", "pen"])("closes the menu with the tap of a %s", async (pointerType) => {
    const button = drawButton();

    await userEvent.click(button);
    press(button, pointerType);
    lift(button, pointerType);

    await waitFor(() => {
      expect(button).toHaveAttribute("aria-expanded", "false");
    });
  });

  test("opens the menu with a `click` alone after a mouse has opened it before", async () => {
    const button = drawButton();

    press(button, "mouse");
    await userEvent.keyboard("{Escape}");

    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test.each([{ button: 2 }, { ctrlKey: true }])("opens the menu with a `click` alone after a press with %o", (init) => {
    const button = drawButton();

    fireEvent.pointerDown(button, { ...init, pointerType: "mouse" });

    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test.each(["mouse", "touch"])("leaves the menu shut when the app prevents the press of the %s", (pointerType) => {
    const button = drawButton({
      onPointerDown: (event) => {
        event.preventDefault();
      },
    });

    press(button, pointerType);
    lift(button, pointerType);

    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("opens the menu with a tap that the app keeps from a link around the button", () => {
    const button = drawButton({
      onClick: (event) => {
        event.preventDefault();
      },
    });

    press(button, "touch");
    lift(button, "touch");

    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  test("keeps the tap that opens the menu from the row around the button", () => {
    const handleRowClick = vi.fn<() => void>();

    render(
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the row is what the test is about
      <div onClick={handleRowClick}>
        <Menu />
      </div>,
    );

    const button = screen.getByText("Actions");

    press(button, "touch");
    lift(button, "touch");

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(handleRowClick).not.toHaveBeenCalled();
  });

  test("gives the app's handlers each event once", async () => {
    const onClick = vi.fn<() => void>();
    const onPointerDown = vi.fn<() => void>();
    const onPointerEnter = vi.fn<() => void>();

    await userEvent.click(drawButton({ onClick, onPointerDown, onPointerEnter }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onPointerEnter).toHaveBeenCalledTimes(1);
  });

  test("leaves the menu shut while it is disabled", () => {
    const button = drawButton({ disabled: true });

    press(button, "touch");
    lift(button, "touch");

    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

describe("the buttons of a menubar with an open menu", () => {
  async function drawBar(): Promise<{ edit: HTMLElement; file: HTMLElement }> {
    render(
      <Menubar>
        <MenubarMenu>
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Open</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu>
          <MenubarTrigger>Edit</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>Undo</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );

    const file = screen.getByText("File");

    await userEvent.click(file);

    return { edit: screen.getByText("Edit"), file };
  }

  test("open another menu as a mouse points at them", async () => {
    const { edit, file } = await drawBar();

    fireEvent.pointerEnter(edit, { pointerType: "mouse" });

    expect(edit).toHaveAttribute("aria-expanded", "true");
    expect(file).toHaveAttribute("aria-expanded", "false");
  });

  test("open another menu with the tap of a finger, not as it comes down", async () => {
    const { edit, file } = await drawBar();

    fireEvent.pointerEnter(edit, { pointerType: "touch" });
    press(edit, "touch");

    expect(edit).toHaveAttribute("aria-expanded", "false");

    lift(edit, "touch");

    expect(edit).toHaveAttribute("aria-expanded", "true");
    expect(file).toHaveAttribute("aria-expanded", "false");
  });
});

describe.each([
  [
    "ContextMenu",
    "menu",
    <ContextMenu key="context-menu">
      <ContextMenuTrigger>Page</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Rename</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>,
  ],
  [
    "DropdownMenu",
    "menu",
    <DropdownMenu key="dropdown-menu" defaultOpen>
      <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
      {DROPDOWN_CONTENT}
    </DropdownMenu>,
  ],
  [
    "Select",
    "listbox",
    <Select key="select" defaultOpen>
      <SelectTrigger aria-label="Color" />
      <SelectContent>
        <SelectItem value="red">Red</SelectItem>
      </SelectContent>
    </Select>,
  ],
])("a finger beside an open %s", (_name, role, menu) => {
  test.each(["touch", "pen"])("closes it with the tap of a %s, so the page takes none of it", async (pointerType) => {
    const page = document.documentElement;

    render(menu);

    const area = screen.queryByText("Page");

    if (area) {
      fireEvent.contextMenu(area);
    }

    // An open menu listens for presses beside it from the next task on.
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve);
      });
    });
    fireEvent.pointerDown(page, { pointerType });

    expect(screen.getByRole(role)).toBeInTheDocument();
    expect(document.body).toHaveStyle({ pointerEvents: "none" });

    fireEvent.click(page);

    await waitFor(() => {
      expect(screen.queryByRole(role)).not.toBeInTheDocument();
    });
  });
});
