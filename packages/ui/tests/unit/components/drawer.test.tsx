import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DirectionProvider } from "#components/direction";
import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "#components/drawer";
import { stubLayout } from "#tests/unit/support/layout";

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

/**
 * Stands in for the part of the window that a person sees, which jsdom does not have, and gives a function that changes
 * it as the on-screen keyboard or a zoom does.
 */
function stubViewport(height: number): (height: number, scale?: number) => void {
  const viewport = Object.assign(new EventTarget(), { height, scale: 1 });

  vi.stubGlobal("visualViewport", viewport);
  Object.assign(Element.prototype, { getAnimations: () => [], scrollIntoView: () => {} });

  return (nextHeight, scale = 1) => {
    Object.assign(viewport, { height: nextHeight, scale });
    act(() => {
      viewport.dispatchEvent(new Event("resize"));
    });
  };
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

  test("takes Tab to a body whose text is taller than its box", async () => {
    const user = userEvent.setup();
    const layout = stubLayout({ scrollHeight: 200 });

    render(
      <Drawer open>
        <DrawerContent>
          <DrawerTitle>What changed</DrawerTitle>
          <DrawerDescription>Every release of this year.</DrawerDescription>
          <DrawerBody>Faster search.</DrawerBody>
          <button type="button">Done</button>
        </DrawerContent>
      </Drawer>,
    );
    layout.report();
    screen.getByRole("button", { name: "Done" }).focus();

    await user.tab();

    expect(screen.getByText("Faster search.")).toHaveFocus();
  });

  test.each([
    ["bottom", "with none above it", 0, true],
    ["bottom", "with some above it", 40, false],
    ["top", "with none below it", 100, true],
    ["top", "with some below it", 40, false],
    ["left", "with some above and below it", 40, true],
  ] as const)("from the %s, a finger on text %s", (direction, _, scrollTop, isDraggable) => {
    stubLayout({ scrollHeight: 200 });
    // Vaul captures the pointer, and an event fired here belongs to none.
    vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {});
    render(
      <Drawer open direction={direction}>
        <DrawerContent>
          <DrawerTitle>What changed</DrawerTitle>
          <DrawerDescription>Every release of this year.</DrawerDescription>
          <DrawerBody>Faster search.</DrawerBody>
        </DrawerContent>
      </Drawer>,
    );

    const body = screen.getByText("Faster search.");

    body.scrollTop = scrollTop;
    fireEvent.pointerDown(body);

    // Vaul's own attribute for a part that a drag must not move the drawer from.
    expect(body.hasAttribute("data-vaul-no-drag")).toBe(!isDraggable);
  });

  test.each([
    [undefined, "false"],
    [0, "true"],
  ])("with fadeFromIndex %s, the first of two snap points dims the page: %s", (fadeFromIndex, isDimmed) => {
    render(
      <Drawer open snapPoints={[0.5, 1]} {...(fadeFromIndex === undefined ? {} : { fadeFromIndex })}>
        <DrawerContent>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list.</DrawerDescription>
        </DrawerContent>
      </Drawer>,
    );

    expect(document.querySelector('[data-slot="drawer-overlay"]')).toHaveAttribute(
      "data-vaul-snap-points-overlay",
      isDimmed,
    );
  });
});

describe("a drawer and the on-screen keyboard", () => {
  const KEYBOARD_HEIGHT = 300;
  const keyboardHeightOf = (drawer: HTMLElement): string => drawer.style.getPropertyValue("--keyboard-height");

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("makes room for it as it comes up, and takes the room back", () => {
    const resize = stubViewport(window.innerHeight);
    const drawer = renderDrawer("ltr");

    resize(window.innerHeight - KEYBOARD_HEIGHT);
    expect(keyboardHeightOf(drawer)).toBe(`${KEYBOARD_HEIGHT}px`);

    resize(window.innerHeight);
    expect(keyboardHeightOf(drawer)).toBe("0px");
  });

  test("makes room for one that is up already", () => {
    stubViewport(window.innerHeight - KEYBOARD_HEIGHT);

    expect(keyboardHeightOf(renderDrawer("ltr"))).toBe(`${KEYBOARD_HEIGHT}px`);
  });

  test("does not take a scrollbar of the page for one", () => {
    stubViewport(window.innerHeight - 17);

    expect(keyboardHeightOf(renderDrawer("ltr"))).toBe("");
  });

  test("does not take a zoom for one", () => {
    const resize = stubViewport(window.innerHeight);
    const drawer = renderDrawer("ltr");

    resize(window.innerHeight / 2, 2);
    expect(keyboardHeightOf(drawer)).toBe("");

    resize((window.innerHeight - KEYBOARD_HEIGHT) / 2, 2);
    expect(keyboardHeightOf(drawer)).toBe(`${KEYBOARD_HEIGHT}px`);
  });

  test("shows the field with the focus in the room that is left", () => {
    const scrollIntoView = vi.fn<(this: Element) => void>();
    const resize = stubViewport(window.innerHeight);

    vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(scrollIntoView);
    render(
      <Drawer open>
        <DrawerContent>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list.</DrawerDescription>
          <input aria-label="Name" />
        </DrawerContent>
      </Drawer>,
    );
    screen.getByRole("textbox").focus();
    scrollIntoView.mockClear();
    resize(window.innerHeight - KEYBOARD_HEIGHT);

    expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole("textbox")]);
  });

  test("leaves it to the browser with repositionInputs off", () => {
    stubViewport(window.innerHeight - KEYBOARD_HEIGHT);
    render(
      <Drawer open repositionInputs={false}>
        <DrawerContent>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list.</DrawerDescription>
        </DrawerContent>
      </Drawer>,
    );

    expect(keyboardHeightOf(screen.getByRole("dialog"))).toBe("");
  });
});
