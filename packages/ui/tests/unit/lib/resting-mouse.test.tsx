import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { Command, CommandInput, CommandItem, CommandList } from "#components/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "#components/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "#components/dropdown-menu";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "#components/menubar";
import { Select, SelectContent, SelectItem, SelectTrigger } from "#components/select";

/** Each list whose highlight follows both the mouse and the keys, open and with the colors in it. */
const LISTS: Readonly<Record<string, ReactElement>> = {
  Command: (
    <Command>
      <CommandInput placeholder="Color" />
      <CommandList>
        <CommandItem>Red</CommandItem>
        <CommandItem>Green</CommandItem>
        <CommandItem>Blue</CommandItem>
      </CommandList>
    </Command>
  ),
  ContextMenu: (
    <ContextMenu>
      <ContextMenuTrigger>Page</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Red</ContextMenuItem>
        <ContextMenuItem>Green</ContextMenuItem>
        <ContextMenuItem>Blue</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  ContextMenuSub: (
    <ContextMenu>
      <ContextMenuTrigger>Page</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuSub open>
          <ContextMenuSubTrigger>Colors</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem>Red</ContextMenuItem>
            <ContextMenuItem>Green</ContextMenuItem>
            <ContextMenuItem>Blue</ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  ),
  DropdownMenu: (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>Colors</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Red</DropdownMenuItem>
        <DropdownMenuItem>Green</DropdownMenuItem>
        <DropdownMenuItem>Blue</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  DropdownMenuSub: (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>Edit</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSub open>
          <DropdownMenuSubTrigger>Colors</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Red</DropdownMenuItem>
            <DropdownMenuItem>Green</DropdownMenuItem>
            <DropdownMenuItem>Blue</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  Menubar: (
    <Menubar defaultValue="colors">
      <MenubarMenu value="colors">
        <MenubarTrigger>Colors</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Red</MenubarItem>
          <MenubarItem>Green</MenubarItem>
          <MenubarItem>Blue</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  MenubarSub: (
    <Menubar defaultValue="edit">
      <MenubarMenu value="edit">
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarSub open>
            <MenubarSubTrigger>Colors</MenubarSubTrigger>
            <MenubarSubContent>
              <MenubarItem>Red</MenubarItem>
              <MenubarItem>Green</MenubarItem>
              <MenubarItem>Blue</MenubarItem>
            </MenubarSubContent>
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  Select: (
    <Select defaultOpen>
      <SelectTrigger aria-label="Color" />
      <SelectContent>
        <SelectItem value="red">Red</SelectItem>
        <SelectItem value="green">Green</SelectItem>
        <SelectItem value="blue">Blue</SelectItem>
      </SelectContent>
    </Select>
  ),
};

interface MousePlace {
  readonly screenX: number;
  readonly screenY: number;
}

const PLACE: MousePlace = { screenX: 200, screenY: 100 };

const getEntry = (name: string): HTMLElement => screen.getByText(name).closest<HTMLElement>("[role]")!;

/** The entry that has the highlight, which a command keeps while the focus stays in its field. */
function getHighlighted(): string | null | undefined {
  const { activeElement } = document;
  const entry = activeElement?.tagName === "INPUT" ? document.querySelector('[aria-selected="true"]') : activeElement;

  return entry?.textContent;
}

/** Sends what a browser does as another entry comes to lie under the mouse, which has moved or not. */
function putUnderMouse(
  name: string,
  place: MousePlace,
  { from, movementX = 0 }: { from?: string; movementX?: number } = {},
): void {
  if (from) {
    fireEvent.pointerOut(getEntry(from), { ...place, pointerType: "mouse", relatedTarget: getEntry(name) });
  }

  fireEvent.pointerMove(getEntry(name), { ...place, movementX, pointerType: "mouse" });
}

/** Draws a list that is open, and waits until its entries are there. */
async function renderOpen(list: ReactElement): Promise<UserEvent> {
  const user = userEvent.setup();

  render(list);

  const area = screen.queryByText("Page");

  if (area) {
    fireEvent.contextMenu(area);
  }

  await screen.findByText("Blue");
  screen.queryByPlaceholderText("Color")?.focus();

  return user;
}

beforeEach(() => {
  // The select and the command scroll to an entry, and the command measures its list; jsdom does neither.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect(): void {}
      observe(): void {}
      unobserve(): void {}
    },
  );
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

describe.each(Object.entries(LISTS))("a mouse that rests on a list, %s", (_, list) => {
  test("leaves the highlight where the keys have put it", async () => {
    const user = await renderOpen(list);

    putUnderMouse("Red", PLACE, { movementX: 4 });
    expect(getHighlighted()).toBe("Red");

    await user.keyboard("{ArrowDown}{ArrowDown}");
    putUnderMouse("Green", PLACE, { from: "Red" });
    expect(getHighlighted()).toBe("Blue");

    await user.keyboard("{ArrowUp}");
    putUnderMouse("Red", PLACE, { from: "Green" });
    expect(getHighlighted()).toBe("Green");
  });

  test("takes the highlight again once it moves", async () => {
    const user = await renderOpen(list);

    putUnderMouse("Red", PLACE, { movementX: 4 });
    await user.keyboard("{ArrowDown}{ArrowDown}");
    putUnderMouse("Green", { ...PLACE, screenY: 101 }, { from: "Red" });

    expect(getHighlighted()).toBe("Green");
  });

  test.each(["pointerDown", "wheel"] as const)("takes the highlight again once it is used: %s", async (use) => {
    const user = await renderOpen(list);

    putUnderMouse("Red", PLACE, { movementX: 4 });
    await user.keyboard("{ArrowDown}{ArrowDown}");
    fireEvent[use](getEntry("Red"), PLACE);
    fireEvent.scroll(getEntry("Red").parentElement!);
    putUnderMouse("Green", PLACE, { from: "Red" });

    expect(getHighlighted()).toBe("Green");
  });
});

describe("a mouse that a list has not seen before", () => {
  const menu = LISTS["DropdownMenu"]!;

  test("counts as at rest after a key, until it moves", async () => {
    const user = await renderOpen(menu);

    await user.keyboard("{End}");
    putUnderMouse("Red", PLACE);
    expect(getHighlighted()).toBe("Blue");

    putUnderMouse("Red", { ...PLACE, screenX: 201 });
    expect(getHighlighted()).toBe("Red");
  });

  test("takes the highlight with its first move after a key", async () => {
    const user = await renderOpen(menu);

    await user.keyboard("{End}");
    putUnderMouse("Red", PLACE, { movementX: 4 });

    expect(getHighlighted()).toBe("Red");
  });

  test("takes the highlight in an app's test, where it has no place on the screen", async () => {
    const user = await renderOpen(menu);

    await user.keyboard("{End}");
    await user.hover(getEntry("Red"));

    expect(getHighlighted()).toBe("Red");
  });

  test.each([
    [
      "Command",
      <Command defaultValue="Blue" key="command">
        <CommandInput placeholder="Color" />
        <CommandList>
          <CommandItem>Red</CommandItem>
          <CommandItem>Blue</CommandItem>
        </CommandList>
      </Command>,
    ],
    [
      "Select",
      <Select defaultOpen defaultValue="blue" key="select">
        <SelectTrigger aria-label="Color" />
        <SelectContent position="popper">
          <SelectItem value="red">Red</SelectItem>
          <SelectItem value="blue">Blue</SelectItem>
        </SelectContent>
      </Select>,
    ],
  ])("leaves the highlight on the value that a list scrolls to as it opens: %s", async (_, list) => {
    await renderOpen(list);
    await waitFor(() => {
      expect(getHighlighted()).toBe("Blue");
    });
    fireEvent.scroll(getEntry("Red").parentElement!);
    putUnderMouse("Red", PLACE);

    expect(getHighlighted()).toBe("Blue");
  });
});

test("an app still gets the events of a mouse at rest", async () => {
  const handlePointerLeave = vi.fn<() => void>();
  const handlePointerMove = vi.fn<() => void>();
  const user = await renderOpen(
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger>Colors</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onPointerLeave={handlePointerLeave}>Red</DropdownMenuItem>
        <DropdownMenuItem onPointerMove={handlePointerMove}>Blue</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>,
  );

  await user.keyboard("{End}");
  putUnderMouse("Blue", PLACE, { from: "Red" });

  expect(handlePointerLeave).toHaveBeenCalledTimes(1);
  expect(handlePointerMove).toHaveBeenCalledTimes(1);
});

test("a command still gives an app its ref", () => {
  const ref = vi.fn<(element: HTMLDivElement | null) => void>();

  render(
    <Command ref={ref}>
      <CommandInput />
    </Command>,
  );

  expect(ref).toHaveBeenCalledWith(document.querySelector('[data-slot="command"]'));
});
