import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";

import { Tabs, TabsList, TabsTrigger } from "#components/tabs";
import { stubLayout } from "#tests/unit/support/layout";
import { addStylesheet } from "#tests/unit/support/stylesheet";

const VIEW = 150;
const TAB = 100;

interface SettingsProps {
  readonly active?: string;
  readonly names?: ReadonlyArray<string>;
}

function Settings({ active, names = ["One", "Two", "Three", "Four"] }: SettingsProps) {
  return (
    <Tabs {...(active === undefined ? { defaultValue: "One" } : { value: active })}>
      <TabsList>
        {names.map((name) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/** Gives the list a view narrower than its tabs, which stand side by side from the side the page reads from. */
function stubRow(direction: "ltr" | "rtl" = "ltr"): ReturnType<typeof stubLayout> {
  const layout = stubLayout({ clientWidth: VIEW, scrollWidth: 4 * TAB });

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function rectOf(this: Element) {
    if (this.role !== "tab") {
      return new DOMRect(0, 0, VIEW, 32);
    }

    const { children, scrollLeft } = this.parentElement!;
    const index = [...children].indexOf(this);

    return new DOMRect((direction === "ltr" ? index * TAB : VIEW - (index + 1) * TAB) - scrollLeft, 0, TAB, 32);
  });

  return layout;
}

/** Lets the list see what changed in it, and then the layout that follows. */
async function settle(layout: ReturnType<typeof stubLayout>): Promise<void> {
  await act(() => Promise.resolve());
  layout.report();
}

describe("TabsInView", () => {
  beforeAll(addStylesheet);

  test("lets a list scroll only while it is wider than its place, for what an app draws past its edges", async () => {
    const layout = stubLayout();
    const { rerender } = render(<Settings names={["One", "Two"]} />);
    const list = screen.getByRole("tablist");

    layout.report();
    expect(getComputedStyle(list).overflowX).not.toBe("auto");

    layout.scrollWidth = 300;
    rerender(<Settings names={["One", "Two", "Three"]} />);
    await settle(layout);
    expect(getComputedStyle(list).overflowX).toBe("auto");

    layout.scrollWidth = 100;
    rerender(<Settings names={["One"]} />);
    await settle(layout);
    expect(getComputedStyle(list).overflowX).not.toBe("auto");
  });

  // The far edge of the third tab is at 300, and 32 of the fourth show past it.
  test.each([
    ["left to right", "ltr", 300 + 32 - VIEW],
    ["right to left", "rtl", -(300 + 32 - VIEW)],
  ] as const)("brings the active tab in view with a piece of the next, %s", async (_, direction, expected) => {
    const layout = stubRow(direction);
    const { rerender } = render(<Settings active="One" />);

    layout.report();
    rerender(<Settings active="Three" />);
    await settle(layout);
    expect(screen.getByRole("tablist").scrollLeft).toBe(expected);
  });

  test("brings the tab the keyboard reaches in view", async () => {
    const layout = stubRow();

    render(<Settings active="Three" />);
    layout.report();
    act(() => {
      screen.getByRole("tab", { name: "Three" }).focus();
    });
    await userEvent.keyboard("{ArrowLeft}");

    expect(screen.getByRole("tab", { name: "Two" })).toHaveFocus();
    expect(screen.getByRole("tablist").scrollLeft).toBe(TAB - 32);
  });

  test("leaves the row where a person scrolled it", async () => {
    const layout = stubRow();

    render(<Settings active="One" />);
    layout.report();

    const list = screen.getByRole("tablist");

    list.scrollLeft = 250;
    list.dispatchEvent(new Event("scroll"));
    await settle(layout);

    expect(list.scrollLeft).toBe(250);
  });

  test("gives the caller the list, and draws the list without a browser", () => {
    const ref = vi.fn();
    const { unmount } = render(
      <Tabs>
        <TabsList ref={ref} />
      </Tabs>,
    );
    const list = screen.getByRole("tablist");

    expect(ref.mock.calls).toEqual([[list]]);
    unmount();
    expect(renderToString(<Settings />)).toContain('role="tablist"');
  });
});
