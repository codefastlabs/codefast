import { render, screen } from "@testing-library/react";

import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarTrigger,
} from "#components/menubar";
import { MENUS, readParts } from "#tests/unit/support/menus";
import { addStylesheet } from "#tests/unit/support/stylesheet";

describe("a disabled part of a menu", () => {
  beforeAll(addStylesheet);

  test.each(Object.keys(MENUS))("looks like a disabled item in a %s", (menu) => {
    const lookOf = ({ opacity, pointerEvents }: CSSStyleDeclaration): string =>
      `opacity ${opacity}, pointer events ${pointerEvents}`;
    const { Label: label, ...working } = readParts(menu, {}, lookOf);
    const { Label: labelBesideThem, ...disabled } = readParts(menu, { disabled: true }, lookOf);
    const { Item: item } = disabled;

    expect(labelBesideThem).toBe(label);
    expect(item).not.toBe(working["Item"]);
    expect(disabled).toStrictEqual({ "Checkbox item": item, Item: item, "Radio item": item, "Sub trigger": item });
  });
});

describe("a menubar", () => {
  beforeAll(addStylesheet);

  test("draws a disabled trigger like a disabled item", () => {
    render(
      <Menubar value="file">
        <MenubarMenu value="file">
          <MenubarTrigger disabled>File</MenubarTrigger>
          <MenubarContent>
            <MenubarItem disabled>Print</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );

    const [trigger, item] = ["File", "Print"].map((name) => {
      const { opacity, pointerEvents } = getComputedStyle(screen.getByText(name));

      return { opacity, pointerEvents };
    });

    expect(item).toEqual({ opacity: "0.5", pointerEvents: "none" });
    expect(trigger).toEqual(item);
  });

  test("draws an icon at the same size in every kind of item", () => {
    render(
      <Menubar value="view">
        <MenubarMenu value="view">
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              <svg data-testid="icon" />
            </MenubarItem>
            <MenubarCheckboxItem>
              <svg data-testid="icon" />
            </MenubarCheckboxItem>
            <MenubarRadioGroup>
              <MenubarRadioItem value="grid">
                <svg data-testid="icon" />
              </MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>,
    );

    expect(screen.getAllByTestId("icon").map((icon) => getComputedStyle(icon).width)).toEqual(["16px", "16px", "16px"]);
  });
});
