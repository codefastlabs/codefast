import { render, screen } from "@testing-library/react";

import { Button } from "#components/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "#components/item";
import { addStylesheet } from "#tests/unit/support/stylesheet";

/** Every length that a size sets, in pixels. */
function lengthsOf(size: "default" | "sm" | "xs"): Record<string, number> {
  const { unmount } = render(
    <Item data-testid="item" size={size}>
      <ItemMedia data-testid="media" variant="image" />
      <ItemContent data-testid="content">
        <ItemTitle>Ada Lovelace</ItemTitle>
        <ItemDescription>ada@example.com</ItemDescription>
      </ItemContent>
    </Item>,
  );
  const item = getComputedStyle(screen.getByTestId("item"));
  const lengths = {
    contentGap: Number.parseFloat(getComputedStyle(screen.getByTestId("content")).rowGap),
    gap: Number.parseFloat(item.rowGap),
    media: Number.parseFloat(getComputedStyle(screen.getByTestId("media")).height),
    paddingBlock: Number.parseFloat(item.paddingBlockStart),
    paddingInline: Number.parseFloat(item.paddingInlineStart),
  };

  unmount();

  return lengths;
}

describe("item", () => {
  beforeAll(addStylesheet);

  test("is smaller at sm than by default, and smaller again at xs", () => {
    const [byDefault, sm, xs] = [lengthsOf("default"), lengthsOf("sm"), lengthsOf("xs")];
    const outOfOrder = Object.keys(sm).filter((name) => !(byDefault[name]! > sm[name]! && sm[name]! > xs[name]!));

    expect(outOfOrder).toEqual([]);
  });

  describe("in a group", () => {
    test.each([
      ["default", "16px"],
      ["sm", "10px"],
      ["xs", "8px"],
    ] as const)("spaces items of size %s by their own size, whatever is in them", (size, gap) => {
      render(
        <ItemGroup data-testid="group">
          <Item size={size}>
            <ItemActions>
              <Button size="xs">Mute</Button>
              <Button size="sm">Message</Button>
            </ItemActions>
          </Item>
        </ItemGroup>,
      );

      expect(getComputedStyle(screen.getByTestId("group")).rowGap).toBe(gap);
    });
  });
});
