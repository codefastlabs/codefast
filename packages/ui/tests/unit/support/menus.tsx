import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "#components/context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "#components/dropdown-menu";
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSub,
  MenubarSubTrigger,
  MenubarTrigger,
} from "#components/menubar";

interface PartProps {
  readonly disabled?: boolean;
  readonly inset?: boolean;
}

/** The three menus, each with one of every part, which gets those of the props it takes. */
const MENUS: Readonly<Record<string, (props: PartProps) => ReactElement>> = {
  ContextMenu: ({ disabled = false, ...inset }) => (
    <ContextMenu>
      <ContextMenuTrigger>Open</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuLabel {...inset}>Label</ContextMenuLabel>
        <ContextMenuItem disabled={disabled} {...inset}>
          Item
        </ContextMenuItem>
        <ContextMenuCheckboxItem disabled={disabled} {...inset}>
          Checkbox item
        </ContextMenuCheckboxItem>
        <ContextMenuRadioGroup>
          <ContextMenuRadioItem disabled={disabled} value="radio" {...inset}>
            Radio item
          </ContextMenuRadioItem>
        </ContextMenuRadioGroup>
        <ContextMenuSub>
          <ContextMenuSubTrigger disabled={disabled} {...inset}>
            Sub trigger
          </ContextMenuSubTrigger>
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  ),
  DropdownMenu: ({ disabled = false, ...inset }) => (
    <DropdownMenu open>
      <DropdownMenuTrigger>Open</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel {...inset}>Label</DropdownMenuLabel>
        <DropdownMenuItem disabled={disabled} {...inset}>
          Item
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem disabled={disabled} {...inset}>
          Checkbox item
        </DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup>
          <DropdownMenuRadioItem disabled={disabled} value="radio" {...inset}>
            Radio item
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={disabled} {...inset}>
            Sub trigger
          </DropdownMenuSubTrigger>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  Menubar: ({ disabled = false, ...inset }) => (
    <Menubar value="menu">
      <MenubarMenu value="menu">
        <MenubarTrigger>Open</MenubarTrigger>
        <MenubarContent>
          <MenubarLabel {...inset}>Label</MenubarLabel>
          <MenubarItem disabled={disabled} {...inset}>
            Item
          </MenubarItem>
          <MenubarCheckboxItem disabled={disabled}>Checkbox item</MenubarCheckboxItem>
          <MenubarRadioGroup>
            <MenubarRadioItem disabled={disabled} value="radio">
              Radio item
            </MenubarRadioItem>
          </MenubarRadioGroup>
          <MenubarSub>
            <MenubarSubTrigger disabled={disabled} {...inset}>
              Sub trigger
            </MenubarSubTrigger>
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
};

/** Draws one of the menus open, and reads one thing of each part in it, by the part's text. */
function readParts(
  menu: keyof typeof MENUS,
  props: PartProps,
  read: (style: CSSStyleDeclaration) => string,
): Readonly<Record<string, string>> {
  const { unmount } = render(MENUS[menu]?.(props));

  if (menu === "ContextMenu") {
    fireEvent.contextMenu(screen.getByText("Open"));
  }

  const names = ["Label", "Item", "Checkbox item", "Radio item", "Sub trigger"];
  const parts = names.map((name) => [name, read(getComputedStyle(screen.getByText(name)))]);

  unmount();

  return Object.fromEntries(parts);
}

export { MENUS, readParts };
