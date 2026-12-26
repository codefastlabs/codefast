import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "#components/drawer";
import type { DrawerProps } from "#components/drawer";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "#components/sheet";
import { addStylesheet } from "#tests/unit/support/stylesheet";

function drawer(props: DrawerProps): ReactElement {
  return (
    <Drawer {...props}>
      <DrawerContent>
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

    expect(Number.parseFloat(panelStyle().maxHeight) / window.innerHeight).toBeCloseTo(0.8);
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

  // Vaul moves the drawer off the screen by the rest of the window, so only one as large as the window shows the share.
  test.each([
    ["bottom", window.innerHeight],
    ["left", window.innerWidth],
    ["right", window.innerWidth],
    ["top", window.innerHeight],
  ] as const)("is that of the window for a drawer from the %s with snap points", (direction, room) => {
    const snapPoints = [0.25, 1];
    const { rerender } = render(drawer({ direction, open: true, snapPoints }));
    const wholeWindow = ["100%", "none", CLEAR, `${room * 0.75}px`];

    expect(AT_A_SNAP_POINT[direction](panelStyle())).toStrictEqual(wholeWindow);

    rerender(drawer({ direction, open: false, snapPoints }));

    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "closed");
    expect(AT_A_SNAP_POINT[direction](panelStyle())).toStrictEqual(wholeWindow);
  });
});
