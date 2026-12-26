import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX } from "react";
import { StrictMode } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "#components/accordion";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "#components/context-menu";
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
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "#components/navigation-menu";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger } from "#components/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#components/tabs";

interface NameProps {
  /** The app's own `id` on what names the part. */
  readonly id?: string;
}

/** Each part that another one names, with its slot, open and with "Files" as the name. */
const NAMED_PARTS: Readonly<Record<string, (name: NameProps) => JSX.Element>> = {
  "accordion-content": (name) => (
    <Accordion defaultValue="files" type="single">
      <AccordionItem value="files">
        <AccordionTrigger {...name}>Files</AccordionTrigger>
        <AccordionContent>Three</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  "context-menu-sub-content": (name) => (
    <ContextMenu>
      <ContextMenuTrigger>Page</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuSub open>
          <ContextMenuSubTrigger {...name}>Files</ContextMenuSubTrigger>
          <ContextMenuSubContent />
        </ContextMenuSub>
      </ContextMenuContent>
    </ContextMenu>
  ),
  "dropdown-menu-content": (name) => (
    <DropdownMenu open>
      <DropdownMenuTrigger {...name}>Files</DropdownMenuTrigger>
      <DropdownMenuContent />
    </DropdownMenu>
  ),
  "dropdown-menu-sub-content": (name) => (
    <DropdownMenu open>
      <DropdownMenuTrigger>Edit</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuSub open>
          <DropdownMenuSubTrigger {...name}>Files</DropdownMenuSubTrigger>
          <DropdownMenuSubContent />
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  "menubar-content": (name) => (
    <Menubar value="files">
      <MenubarMenu value="files">
        <MenubarTrigger {...name}>Files</MenubarTrigger>
        <MenubarContent />
      </MenubarMenu>
    </Menubar>
  ),
  "menubar-sub-content": (name) => (
    <Menubar value="edit">
      <MenubarMenu value="edit">
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarSub open>
            <MenubarSubTrigger {...name}>Files</MenubarSubTrigger>
            <MenubarSubContent />
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  ),
  "navigation-menu-content": (name) => (
    <NavigationMenu value="files">
      <NavigationMenuList>
        <NavigationMenuItem value="files">
          <NavigationMenuTrigger {...name}>Files</NavigationMenuTrigger>
          <NavigationMenuContent />
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  ),
  "select-group": (name) => (
    <Select open value="one">
      <SelectTrigger />
      <SelectContent>
        <SelectGroup>
          <SelectLabel {...name}>Files</SelectLabel>
          <SelectItem value="one">One</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
  "tabs-content": (name) => (
    <Tabs defaultValue="files">
      <TabsList>
        <TabsTrigger value="files" {...name}>
          Files
        </TabsTrigger>
      </TabsList>
      <TabsContent value="files">Three</TabsContent>
    </Tabs>
  ),
};

/** Draws a part, and opens the menu that is only there after a press of the right button. */
async function renderPart(slot: string, name: NameProps): Promise<Element | null> {
  render(<StrictMode>{NAMED_PARTS[slot]?.(name)}</StrictMode>);

  if (slot.startsWith("context-menu")) {
    fireEvent.contextMenu(screen.getByText("Page"));
  }

  await act(async () => {});

  return document.querySelector(`[data-slot="${slot}"]`);
}

describe.each(Object.keys(NAMED_PARTS))("the name of %s", (slot) => {
  test.each([
    ["", {}],
    [" also when that has an id of its own", { id: "own" }],
  ])("is the text that Radix takes it from,%s", async (_, name) => {
    expect(await renderPart(slot, name)).toHaveAccessibleName("Files");
  });
});

test("a menu is named by the button that `asChild` puts in the trigger's place", () => {
  render(
    <DropdownMenu open>
      <DropdownMenuTrigger asChild>
        <button id="own" type="button">
          Files
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent />
    </DropdownMenu>,
  );

  expect(screen.getByRole("menu")).toHaveAccessibleName("Files");
});

test("an accordion's panel has its name when it opens later", async () => {
  render(
    <Accordion type="single">
      <AccordionItem value="files">
        <AccordionTrigger id="own">Files</AccordionTrigger>
        <AccordionContent>Three</AccordionContent>
      </AccordionItem>
    </Accordion>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Files" }));

  expect(screen.getByRole("region")).toHaveAccessibleName("Files");
});

test.each([
  ["the panel alone", {}],
  ["both", { id: "own-tab" }],
])("a tab and its panel point at each other when %s has an id of the app's own", (_, tab) => {
  render(
    <Tabs defaultValue="files">
      <TabsList>
        <TabsTrigger value="files" {...tab}>
          Files
        </TabsTrigger>
        <TabsTrigger value="teams">Teams</TabsTrigger>
      </TabsList>
      <TabsContent id="own-panel" value="files">
        Three
      </TabsContent>
      <TabsContent value="teams">Two</TabsContent>
    </Tabs>,
  );

  expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute("aria-controls", "own-panel");
  expect(screen.getByRole("tabpanel")).toHaveAccessibleName("Files");
});

test("a menu's button points at a menu with an id of the app's own each time it opens", async () => {
  render(
    <DropdownMenu>
      <DropdownMenuTrigger>Files</DropdownMenuTrigger>
      <DropdownMenuContent id="own" />
    </DropdownMenu>,
  );

  for (const key of ["{Enter}", "{Escape}", "{Enter}"]) {
    act(() => {
      screen.getByRole("button", { hidden: true }).focus();
    });
    await userEvent.keyboard(key);
  }

  expect(screen.getByRole("button", { hidden: true })).toHaveAttribute("aria-controls", "own");
});

test("a name that the app gives stays, also while nothing has it yet", () => {
  render(
    <DropdownMenu open>
      <DropdownMenuTrigger id="own">Files</DropdownMenuTrigger>
      <DropdownMenuContent aria-labelledby="later" />
    </DropdownMenu>,
  );

  expect(screen.getByRole("menu")).toHaveAttribute("aria-labelledby", "later");
});
