import { render, screen } from "@testing-library/react";

import { DirectionProvider } from "#components/direction";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "#components/drawer";

function renderDrawer(dir: "ltr" | "rtl", direction?: "bottom" | "left" | "right"): HTMLElement {
  render(
    <DirectionProvider dir={dir}>
      <Drawer open {...(direction === undefined ? {} : { direction })}>
        <DrawerContent>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list.</DrawerDescription>
        </DrawerContent>
      </Drawer>
    </DirectionProvider>,
  );

  return screen.getByRole("dialog");
}

describe("drawer", () => {
  test.each([
    ["ltr", "left", "left"],
    ["rtl", "left", "right"],
    ["rtl", "right", "left"],
    ["rtl", "bottom", "bottom"],
    ["rtl", undefined, "bottom"],
  ] as const)("under %s, direction %s opens from the %s", (dir, direction, side) => {
    expect(renderDrawer(dir, direction)).toHaveAttribute("data-vaul-drawer-direction", side);
  });

  test("sits on the physical side vaul slides and drags along", () => {
    expect(renderDrawer("ltr", "left")).toHaveClass(
      "data-[vaul-drawer-direction=left]:left-0",
      "data-[vaul-drawer-direction=right]:right-0",
    );
  });
});
