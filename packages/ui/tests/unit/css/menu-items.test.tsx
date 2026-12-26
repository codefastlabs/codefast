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
