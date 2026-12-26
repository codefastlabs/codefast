import { render, screen } from "@testing-library/react";

import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "#components/item";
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
});
