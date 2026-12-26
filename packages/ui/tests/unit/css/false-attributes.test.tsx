import { render, screen } from "@testing-library/react";

import { Label } from "#components/label";
import { MENUS, readParts } from "#tests/unit/support/menus";
import { addStylesheet, compilePreset } from "#tests/unit/support/stylesheet";

describe("a data attribute set to false", () => {
  beforeAll(addStylesheet);

  test("counts as left out in every variant the package uses", async () => {
    const root = await compilePreset();
    const attributes = new Set<string>();

    root.walkRules(({ selector }) => {
      for (const [, attribute = ""] of selector.matchAll(/\[(data-[\w-]+)\](?!:not\(\[\1="false"\]\))/g)) {
        attributes.add(attribute);
      }
    });

    // A slot is a name, never a flag. Any other attribute here needs a variant in `foundation/variants.css`.
    expect([...attributes]).toStrictEqual(["data-slot"]);
  });

  test.each(Object.keys(MENUS))("does not indent a part of a %s", (menu) => {
    const indentOf = (style: CSSStyleDeclaration): string => style.paddingInlineStart;
    const leftOut = readParts(menu, {}, indentOf);

    expect(readParts(menu, { inset: false }, indentOf)).toStrictEqual(leftOut);
    expect(readParts(menu, { inset: true }, indentOf)).not.toStrictEqual(leftOut);
  });

  test("does not turn a Label red", () => {
    render(
      <>
        <Label>Left out</Label>
        <Label data-invalid={false}>False</Label>
        <Label data-invalid>True</Label>
      </>,
    );

    const colorOf = (text: string): string => getComputedStyle(screen.getByText(text)).color;

    expect(colorOf("False")).toBe(colorOf("Left out"));
    expect(colorOf("True")).not.toBe(colorOf("Left out"));
  });
});
