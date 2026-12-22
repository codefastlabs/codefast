import { fireEvent, render, screen } from "@testing-library/react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "#components/context-menu";

describe("context-menu", () => {
  test("animates out on close and renders a submenu outside the menu's scrolling box", async () => {
    render(
      <ContextMenu>
        <ContextMenuTrigger>Area</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuSub open>
            <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem>Rename</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
        </ContextMenuContent>
      </ContextMenu>,
    );

    fireEvent.contextMenu(screen.getByText("Area"));

    const submenu = (await screen.findByText("Rename")).closest('[data-slot="context-menu-sub-content"]');
    const menu = document.querySelector('[data-slot="context-menu-content"]');

    expect(menu).toHaveClass("data-closed:animate-out");
    expect(submenu).toHaveClass("ring-1");
    expect(submenu).not.toHaveClass("border");
    expect(menu).not.toContainElement(submenu as HTMLElement);
  });
});
