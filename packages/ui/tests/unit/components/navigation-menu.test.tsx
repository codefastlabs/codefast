import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from "#components/navigation-menu";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** The box the stylesheet gives the open panel of a menu. */
function panelBox({ children, viewport }: { children?: ReactNode; viewport?: boolean }): Record<string, string> {
  const { unmount } = render(
    <NavigationMenu defaultValue="docs" viewport={viewport ?? true}>
      <NavigationMenuList>
        <NavigationMenuItem value="docs">
          <NavigationMenuTrigger>Docs</NavigationMenuTrigger>
          <NavigationMenuContent data-testid="panel">Guides</NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
      {children}
    </NavigationMenu>,
  );
  const { animationDuration, boxShadow, marginTop, overflow, position, top, width } = getComputedStyle(
    screen.getByTestId("panel"),
  );

  unmount();

  return { animationDuration, boxShadow, marginTop, overflow, position, top, width };
}

describe("navigation-menu", () => {
  test("styles an active link through the empty attribute Radix sets", () => {
    render(
      <NavigationMenu>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuLink active href="#docs">
              Docs
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );

    const link = screen.getByRole("link", { name: "Docs" });

    // `data-active:` matches a bare attribute; `data-[active=true]:` never does.
    expect(link).toHaveAttribute("data-active", "");
    expect(link).toHaveClass("data-active:bg-muted/50");
    expect(link.className).not.toContain("data-[active=true]");
  });

  test("goes from a pressed trigger to the first link, also where a press gives a button no focus", async () => {
    const onClick = vi.fn();

    render(
      <NavigationMenu viewport={false}>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger onClick={onClick}>Docs</NavigationMenuTrigger>
            <NavigationMenuContent>
              <NavigationMenuLink href="#first">First</NavigationMenuLink>
              <NavigationMenuLink href="#last">Last</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );

    // A press that moves no focus, as in Safari.
    fireEvent.click(screen.getByRole("button", { name: "Docs" }));
    expect(screen.getByRole("button", { name: "Docs" })).toHaveFocus();
    expect(onClick).toHaveBeenCalledTimes(1);

    await userEvent.tab();
    expect(screen.getByRole("link", { name: "First" })).toHaveFocus();
  });

  describe("a panel", () => {
    beforeAll(async () => {
      await addStylesheet();
      // Radix measures the panel for the viewport.
      vi.stubGlobal(
        "ResizeObserver",
        class {
          disconnect(): void {}
          observe(): void {}
          unobserve(): void {}
        },
      );
    });

    afterAll(() => {
      vi.unstubAllGlobals();
    });

    test("is a popover of its own with no viewport to open in", () => {
      const own = panelBox({ viewport: false });

      expect(own).toMatchObject({ overflow: "hidden", position: "absolute", top: "100%" });
      expect(own).not.toEqual(panelBox({}));
    });

    test("fills a viewport placed by hand as it fills the menu's own", () => {
      const placed = panelBox({ children: <NavigationMenuViewport />, viewport: false });

      expect(placed).toEqual(panelBox({}));
    });
  });
});
