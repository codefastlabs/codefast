import { render, screen } from "@testing-library/react";

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "#components/navigation-menu";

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
});
