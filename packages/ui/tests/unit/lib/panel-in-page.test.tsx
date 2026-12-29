import { act, render, screen } from "@testing-library/react";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "#components/navigation-menu";
import { stubLayout } from "#tests/unit/support/layout";

interface Place {
  readonly direction?: "ltr" | "rtl";
  readonly page: number;
  readonly panel: number;
}

/** Opens a menu that stands from 600 to 900 in a page, and tells where the left edge of its panel comes. */
async function placePanel(viewport: boolean, { direction = "ltr", page, panel }: Place): Promise<number> {
  const layout = stubLayout();
  const menu = new DOMRect(600, 0, 300, 36);

  vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockReturnValue(document.body);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(panel);
  vi.spyOn(document.body, "getBoundingClientRect").mockReturnValue(menu);
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(page);
  render(
    <NavigationMenu defaultValue="docs" style={{ direction }} viewport={viewport}>
      <NavigationMenuList>
        <NavigationMenuItem value="docs">
          <NavigationMenuTrigger>Docs</NavigationMenuTrigger>
          <NavigationMenuContent data-testid="panel" style={{ direction }}>
            Guides
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>,
  );
  layout.report();
  // Radix hears of the panel's new place in a moment.
  await act(() => Promise.resolve());

  const content = screen.getByTestId("panel");
  const box = viewport ? content.closest('[data-slot="navigation-menu-viewport"]')!.parentElement! : content;
  const start = direction === "ltr" ? menu.left : menu.right - panel;

  return start + Number.parseFloat(box.style.translate);
}

describe("PanelInPage", () => {
  describe.each([
    ["in the menu's own box", true],
    ["under its trigger", false],
  ])("a panel %s", (_, viewport) => {
    test.each([
      ["starts with the menu when there is room", { page: 1200, panel: 500 }, 600],
      ["ends with the menu when there is none", { page: 1000, panel: 500 }, 400],
      ["stays inside a page that is hardly wider", { page: 1000, panel: 950 }, 42],
      ["starts at the edge of a page that is narrower", { page: 1000, panel: 1100 }, 0],
    ])("%s", async (_name, place, left) => {
      await expect(placePanel(viewport, place)).resolves.toBe(left);
    });
  });

  test("lines up from the right in a page that reads from there", async () => {
    await expect(placePanel(false, { direction: "rtl", page: 1000, panel: 500 })).resolves.toBe(400);
  });

  test("goes to the other end there when the panel would leave the page on the left", async () => {
    await expect(placePanel(false, { direction: "rtl", page: 1600, panel: 950 })).resolves.toBe(600);
  });

  test("draws the menu where the page has no layout to measure", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    render(
      <NavigationMenu defaultValue="docs" viewport={false}>
        <NavigationMenuList>
          <NavigationMenuItem value="docs">
            <NavigationMenuTrigger>Docs</NavigationMenuTrigger>
            <NavigationMenuContent>Guides</NavigationMenuContent>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>,
    );
    await act(() => Promise.resolve());

    expect(screen.getByText("Guides")).toBeInTheDocument();
  });
});
