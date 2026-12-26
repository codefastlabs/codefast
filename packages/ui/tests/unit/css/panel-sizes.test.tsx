import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import { AlertDialogBody } from "#components/alert-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "#components/context-menu";
import { DialogBody } from "#components/dialog";
import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerTitle } from "#components/drawer";
import type { DrawerContentProps, DrawerProps } from "#components/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "#components/dropdown-menu";
import {
  Menubar,
  MenubarContent,
  MenubarMenu,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from "#components/menubar";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetTitle } from "#components/sheet";
import { stubLayout } from "#tests/unit/support/layout";
import { addStylesheet } from "#tests/unit/support/stylesheet";

function drawer(props: DrawerProps, content: DrawerContentProps = {}): ReactElement {
  return (
    <Drawer {...props}>
      <DrawerContent {...content}>
        <DrawerTitle>Filters</DrawerTitle>
        <DrawerDescription>Narrow the list.</DrawerDescription>
      </DrawerContent>
    </Drawer>
  );
}

function panelStyle(): CSSStyleDeclaration {
  return getComputedStyle(screen.getByRole("dialog"));
}

const CLEAR = "rgba(0, 0, 0, 0)";

/** What a drawer from each side has at a snap point, by the compiled stylesheet: its size, and the border past the edge. */
const AT_A_SNAP_POINT = {
  bottom: (style: CSSStyleDeclaration) => [
    style.height,
    style.maxHeight,
    style.borderBottomColor,
    style.borderBottomWidth,
  ],
  left: (style: CSSStyleDeclaration) => [style.width, style.maxWidth, style.borderLeftColor, style.borderLeftWidth],
  right: (style: CSSStyleDeclaration) => [style.width, style.maxWidth, style.borderRightColor, style.borderRightWidth],
  top: (style: CSSStyleDeclaration) => [style.height, style.maxHeight, style.borderTopColor, style.borderTopWidth],
} as const;

describe("the size of a panel", () => {
  beforeAll(addStylesheet);

  test.each(["bottom", "top"] as const)("leaves a fifth of the window beside a drawer from the %s", (direction) => {
    render(drawer({ direction, open: true }));

    // The second is the room above the on-screen keyboard: here, all of the window.
    const [share, room] = panelStyle()
      .maxHeight.replace(/^min\((.*)\)$/, "$1")
      .split(", ");

    expect(Number.parseFloat(share ?? "") / window.innerHeight).toBeCloseTo(0.8);
    expect(room).toBe("100% + 0px");
  });

  test.each(["bottom", "top"] as const)("leaves a fifth of the window beside a sheet from the %s", (side) => {
    render(
      <Sheet open>
        <SheetContent side={side}>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow the list.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );

    expect(Number.parseFloat(panelStyle().maxHeight) / window.innerHeight).toBeCloseTo(0.8);
    expect(panelStyle().overflowY).toBe("auto");
  });

  test.each([
    ["left", "w-full sm:max-w-md"],
    ["right", "w-full sm:max-w-md"],
    ["bottom", "max-h-none"],
    ["top", "max-h-none"],
  ] as const)("is only the app's own for a drawer from the %s with %s", (direction, className) => {
    render(drawer({ direction, open: true }, { className }));

    const sizes = [...screen.getByRole("dialog").classList].filter((name) => /(?:^|:)(?:w|max-w|max-h)-/.test(name));

    expect(sizes).toEqual(className.split(" "));
  });

  // Vaul moves the drawer off the screen by the rest of the window, so only one as large as the window shows the share.
  test.each([
    ["bottom", window.innerHeight, "100%"],
    ["left", window.innerWidth, "none"],
    ["right", window.innerWidth, "none"],
    ["top", window.innerHeight, "calc(100% + 0px)"],
  ] as const)("is that of the window for a drawer from the %s with snap points", (direction, room, most) => {
    const snapPoints = [0.25, 1];
    const { rerender } = render(drawer({ direction, open: true, snapPoints }));
    const wholeWindow = ["100%", most, CLEAR, `${room * 0.75}px`];

    expect(AT_A_SNAP_POINT[direction](panelStyle())).toStrictEqual(wholeWindow);

    rerender(drawer({ direction, open: false, snapPoints }));

    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "closed");
    expect(AT_A_SNAP_POINT[direction](panelStyle())).toStrictEqual(wholeWindow);
  });
});

describe("the height of a menu", () => {
  beforeAll(addStylesheet);

  // Radix measures the room between the trigger, or the edge of the window, and the other edge.
  test.each([
    [
      "context menu",
      <ContextMenu key="menu">
        <ContextMenuTrigger>Open</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuSub open>
            <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
            <ContextMenuSubContent />
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>,
    ],
    [
      "dropdown menu",
      <DropdownMenu key="menu" open>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub open>
            <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent />
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    ],
    [
      "menubar",
      <Menubar key="menu" value="menu">
        <MenubarMenu value="menu">
          <MenubarTrigger>Open</MenubarTrigger>
          <MenubarContent>
            <MenubarSub open>
              <MenubarSubTrigger>More</MenubarSubTrigger>
              <MenubarSubContent />
            </MenubarSub>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    ],
  ])("ends at the edge of the window, and the rest scrolls, in both panels of a %s", async (name, menu) => {
    const windowHeight = 300;

    stubLayout({ clientHeight: windowHeight });
    render(menu);

    if (name === "context menu") {
      fireEvent.contextMenu(screen.getByText("Open"));
    }

    // Radix places a panel in a microtask.
    await act(async () => {});

    const panels = screen.getAllByRole("menu", { hidden: true }).map((panel) => {
      const { maxHeight, overflowY } = getComputedStyle(panel);

      return { fits: Number.parseFloat(maxHeight) <= windowHeight, overflowY };
    });

    expect(panels).toEqual([
      { fits: true, overflowY: "auto" },
      { fits: true, overflowY: "auto" },
    ]);
  });
});

describe("the part of a panel that scrolls", () => {
  beforeAll(addStylesheet);

  // The box cuts off what is outside it: a ring is two pixels wide, two pixels from its control.
  test.each([
    ["a dialog", DialogBody],
    ["an alert dialog", AlertDialogBody],
    ["a sheet", SheetBody],
    ["a drawer", DrawerBody],
  ])("has room for the ring of the first and the last control in %s, and takes no more of the panel", (_, Body) => {
    stubLayout();
    render(<Body data-testid="body" />);

    const { marginBottom, marginTop, paddingBottom, paddingTop } = getComputedStyle(screen.getByTestId("body"));

    expect([paddingTop, paddingBottom]).toEqual(["4px", "4px"]);
    expect([marginTop, marginBottom]).toEqual(["-4px", "-4px"]);
  });
});
