import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { JSX, ReactElement } from "react";

import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "#components/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "#components/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger } from "#components/select";
import { ClosingTap } from "#lib/closing-tap";

type PressOutsideHandler = (event: CustomEvent<{ readonly originalEvent: PointerEvent }>) => void;

interface MenuProps {
  readonly onPointerDownOutside?: PressOutsideHandler;
}

/** Each part that keeps the page from presses while it is open, with the role of what it opens. */
const MENUS: ReadonlyArray<[string, "listbox" | "menu", (props: MenuProps) => ReactElement]> = [
  [
    "ContextMenu",
    "menu",
    (props) => (
      <ContextMenu>
        <ContextMenuTrigger>Page</ContextMenuTrigger>
        <ContextMenuContent {...props}>
          <ContextMenuItem>Rename</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ),
  ],
  [
    "DropdownMenu",
    "menu",
    (props) => (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent {...props}>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  ],
  [
    "Select",
    "listbox",
    (props) => (
      <Select defaultOpen>
        <SelectTrigger aria-label="Color" />
        <SelectContent {...props}>
          <SelectItem value="red">Red</SelectItem>
        </SelectContent>
      </Select>
    ),
  ],
];

const page = document.documentElement;

/** Draws a button and a menu that is open, and waits until the menu listens for presses outside it. */
async function drawOpen(Menu: (props: MenuProps) => ReactElement, props: MenuProps = {}): Promise<HTMLElement> {
  render(
    <>
      <button type="button">Delete</button>
      <Menu {...props} />
    </>,
  );

  const area = screen.queryByText("Page");

  if (area) {
    fireEvent.contextMenu(area);
  }

  await new Promise((resolve) => {
    setTimeout(resolve);
  });

  return screen.getByText("Delete");
}

/** Whether the browser may press something at the end of a tap that begins on an element. */
function isTapWhole(target: Element, { pointerType = "touch" } = {}): boolean {
  fireEvent.pointerDown(target, { pointerType });

  return fireEvent.touchEnd(target);
}

function putUnderFinger(element: Element): void {
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => element });
}

afterEach(() => {
  Reflect.deleteProperty(document, "elementFromPoint");
});

describe.each(MENUS)("a press outside an open %s", (_name, role, Menu) => {
  test("closes it, and the tap ends there", async () => {
    await drawOpen(Menu);

    expect(screen.getByRole(role)).toBeInTheDocument();
    expect(isTapWhole(page)).toBe(false);

    await waitFor(() => {
      expect(screen.queryByRole(role)).not.toBeInTheDocument();
    });
  });

  test("leaves the next tap whole", async () => {
    const button = await drawOpen(Menu);

    fireEvent.pointerDown(page, { pointerType: "mouse" });

    expect(isTapWhole(button)).toBe(true);
    expect(isTapWhole(page)).toBe(true);
  });

  test("ends there when it began on the overlay of a dialog, with a button of the dialog under it", async () => {
    const overlay = document.createElement("div");

    document.body.append(overlay);
    putUnderFinger(await drawOpen(Menu));

    expect(isTapWhole(overlay)).toBe(false);

    overlay.remove();
  });

  test("stays whole on what takes presses beside an open menu, such as a toast", async () => {
    const toast = document.createElement("button");

    document.body.append(toast);
    await drawOpen(Menu);
    putUnderFinger(toast);

    expect(isTapWhole(toast)).toBe(true);

    toast.remove();
  });

  test("leaves it open when the app says so", async () => {
    await drawOpen(Menu, {
      onPointerDownOutside: (event) => {
        event.preventDefault();
      },
    });

    fireEvent.pointerDown(page, { pointerType: "touch" });

    expect(screen.getByRole(role)).toBeInTheDocument();
  });
});

describe("ClosingTap", () => {
  /** Draws a layer, and returns what the layer does for a press outside it. */
  function drawLayer(): (press: PointerEvent) => void {
    const handlers = new Set<PressOutsideHandler | undefined>();

    function Layer({ onPointerDownOutside }: MenuProps): JSX.Element {
      handlers.add(onPointerDownOutside);

      return <div />;
    }

    render(
      <ClosingTap>
        <Layer />
      </ClosingTap>,
    );

    return (press) => {
      for (const handler of handlers) {
        handler?.(new CustomEvent("pointerDownOutside", { detail: { originalEvent: press } }));
      }
    };
  }

  test("ends the tap of a press that closes the layer at once", () => {
    page.addEventListener("pointerdown", drawLayer(), { once: true });

    expect(isTapWhole(page)).toBe(false);
  });

  test("leaves alone a tap that was over before the layer closed", () => {
    const close = drawLayer();
    const press = new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" });

    page.dispatchEvent(press);
    close(press);

    expect(fireEvent.touchEnd(page)).toBe(true);
  });

  test("leaves alone a finger that went on to scroll the page", () => {
    const end = new TouchEvent("touchend", { bubbles: true, cancelable: false });
    const preventDefault = vi.spyOn(end, "preventDefault");

    page.addEventListener("pointerdown", drawLayer(), { once: true });
    fireEvent.pointerDown(page, { pointerType: "touch" });
    fireEvent(page, end);

    expect(preventDefault).not.toHaveBeenCalled();
  });
});
