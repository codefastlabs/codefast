import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import { ContextMenu, ContextMenuArrow, ContextMenuContent, ContextMenuTrigger } from "#components/context-menu";
import { DropdownMenu, DropdownMenuArrow, DropdownMenuContent, DropdownMenuTrigger } from "#components/dropdown-menu";
import { HoverCard, HoverCardArrow, HoverCardContent, HoverCardTrigger } from "#components/hover-card";
import { Menubar, MenubarArrow, MenubarContent, MenubarMenu, MenubarTrigger } from "#components/menubar";
import { Popover, PopoverArrow, PopoverContent, PopoverTrigger } from "#components/popover";
import { addStylesheet } from "#tests/unit/support/stylesheet";

type ArrowProps = Pick<Parameters<typeof PopoverArrow>[0], "asChild" | "children">;

/** Every popup that has an arrow, open. */
const POPUPS: Readonly<Record<string, (props: ArrowProps) => ReactElement>> = {
  ContextMenu: (props) => (
    <ContextMenu>
      <ContextMenuTrigger>Open</ContextMenuTrigger>
      <ContextMenuContent data-testid="panel">
        <ContextMenuArrow data-testid="arrow" {...props} />
      </ContextMenuContent>
    </ContextMenu>
  ),
  DropdownMenu: (props) => (
    <DropdownMenu open>
      <DropdownMenuTrigger>Open</DropdownMenuTrigger>
      <DropdownMenuContent data-testid="panel">
        <DropdownMenuArrow data-testid="arrow" {...props} />
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  HoverCard: (props) => (
    <HoverCard open>
      <HoverCardTrigger>Open</HoverCardTrigger>
      <HoverCardContent data-testid="panel">
        <HoverCardArrow data-testid="arrow" {...props} />
      </HoverCardContent>
    </HoverCard>
  ),
  Menubar: (props) => (
    <Menubar value="menu">
      <MenubarMenu value="menu">
        <MenubarTrigger>Open</MenubarTrigger>
        <MenubarContent data-testid="panel">
          <MenubarArrow data-testid="arrow" {...props} />
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  Popover: (props) => (
    <Popover open>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent data-testid="panel">
        <PopoverArrow data-testid="arrow" {...props} />
      </PopoverContent>
    </Popover>
  ),
};

/** Draws one popup, and reads its arrow's style and its panel's by the compiled stylesheet. */
function stylesOf(
  popup: keyof typeof POPUPS,
  props: ArrowProps = {},
): { readonly arrow: CSSStyleDeclaration; readonly panel: CSSStyleDeclaration } {
  render(POPUPS[popup]?.(props));

  if (popup === "ContextMenu") {
    fireEvent.contextMenu(screen.getByText("Open"));
  }

  return {
    arrow: getComputedStyle(screen.getByTestId("arrow")),
    panel: getComputedStyle(screen.getByTestId("panel")),
  };
}

describe("PopupArrow", () => {
  beforeAll(addStylesheet);

  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(["light", "dark"])("in the %s color scheme", (scheme) => {
    beforeAll(() => {
      document.documentElement.classList.toggle("dark", scheme === "dark");
    });

    afterAll(() => {
      document.documentElement.classList.remove("dark");
    });

    test.each(Object.keys(POPUPS))("continues the outline of a %s", (popup) => {
      const { arrow, panel } = stylesOf(popup);
      const ring = /([a-z]+\([^)]+\)) 0px 0px 0px (\d)px/.exec(panel.boxShadow);

      expect(arrow.fill).toBe(panel.backgroundColor);
      expect(arrow.stroke).toBe(ring?.[1]);
      // The fill covers the inner half of the line.
      expect(arrow.paintOrder).toBe("stroke");
      expect(Number.parseFloat(arrow.strokeWidth)).toBe(2 * Number(ring?.[2]));
    });
  });

  describe("while the panel opens", () => {
    /** Reads the motion a panel opens with, which Radix holds back until it has a place for the panel. */
    function openingOf(panel: HTMLElement): string {
      panel.style.removeProperty("animation");

      return getComputedStyle(panel).animationName;
    }

    // A transform holds the arrow inside the panel's box, and a box that scrolls then cuts it off until the end.
    test.each(Object.keys(POPUPS))("is whole from the first frame in a %s", (popup) => {
      const { panel } = stylesOf(popup);

      expect(openingOf(screen.getByTestId("panel"))).toBe(panel.overflowY === "visible" ? "enter" : "fade-in-place");
    });

    test("and is not in it, changes nothing", () => {
      render(
        <DropdownMenu open>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent data-testid="panel" />
        </DropdownMenu>,
      );

      expect(openingOf(screen.getByTestId("panel"))).toBe("enter");
    });
  });

  test.each(Object.keys(POPUPS))("draws no outline on a shape of your own in a %s", (popup) => {
    const { arrow } = stylesOf(popup, { asChild: true, children: <div /> });

    expect(arrow.stroke).toBe("none");
  });
});
