import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DirectionProvider } from "#components/direction";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "#components/drawer";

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

  test.each([
    [undefined, "Apply"],
    [false, "Filters"],
  ])("with autoFocus %s, opening leaves the focus on %s", async (autoFocus, focused) => {
    const user = userEvent.setup();

    render(
      <Drawer {...(autoFocus === undefined ? {} : { autoFocus })}>
        <DrawerTrigger>Filters</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Filter the list</DrawerTitle>
          <DrawerDescription>Narrow the list.</DrawerDescription>
          <button type="button">Apply</button>
        </DrawerContent>
      </Drawer>,
    );
    await user.click(screen.getByText("Filters"));
    await screen.findByRole("dialog");

    expect(screen.getByText(focused)).toHaveFocus();
  });
});
