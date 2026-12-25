import { act, render, screen } from "@testing-library/react";
import type { ReactNode, Ref } from "react";
import { createRef } from "react";

import { useScrollTabStop } from "#hooks/use-scroll-tab-stop";
import { stubLayout } from "#tests/unit/support/layout";

const OVERFLOWING = { clientHeight: 100, scrollHeight: 900 };
const LINK = '<a href="#next">Next</a>';

function Scroller({ scrollerRef }: { readonly scrollerRef?: Ref<HTMLDivElement> }): ReactNode {
  return (
    <div data-testid="scroller" {...useScrollTabStop(scrollerRef)}>
      Text
    </div>
  );
}

function scroller(): HTMLElement {
  return screen.getByTestId("scroller");
}

/** Changes what the scroller holds, and waits for the observer of mutations, which reports in a microtask. */
async function replaceContent(html: string): Promise<void> {
  await act(async () => {
    scroller().innerHTML = html;
  });
}

describe("useScrollTabStop", () => {
  test.each([
    ["taller than its box", { scrollHeight: 900 }, "0"],
    ["wider than its box", { scrollWidth: 900 }, "0"],
    ["as large as its box", {}, null],
    ["a rounded pixel larger", { scrollHeight: 101, scrollWidth: 101 }, null],
  ])("with text %s", (_, sizes, tabIndex) => {
    const layout = stubLayout(sizes);

    render(<Scroller />);
    layout.report();

    expect(scroller().getAttribute("tabindex")).toBe(tabIndex);
  });

  test.each([
    ["a link", LINK],
    ["a field", '<input aria-label="Name">'],
    ["editable text", "<p contenteditable>Draft</p>"],
    ["an element with a stop of its own", '<div tabindex="0">Board</div>'],
  ])("leaves the stop to %s inside", (_, html) => {
    const layout = stubLayout(OVERFLOWING);

    render(<Scroller />);
    scroller().innerHTML = html;
    layout.report();

    expect(scroller()).not.toHaveAttribute("tabindex");
  });

  test.each([
    ["a button that is off", "<button disabled>Save</button>"],
    ["a button out of the Tab order", '<button tabindex="-1">Save</button>'],
    ["a link that is not shown", `<p hidden>${LINK}</p>`],
    ["an inert link", `<p inert>${LINK}</p>`],
    ["a hidden field", '<input type="hidden">'],
  ])("is a stop around %s", (_, html) => {
    const layout = stubLayout(OVERFLOWING);

    render(<Scroller />);
    scroller().innerHTML = html;
    layout.report();

    expect(scroller()).toHaveAttribute("tabindex", "0");
  });

  test.each([
    ["not shown", { hidden: true }],
    ["inert", { inert: true }],
  ])("counts the link inside while the panel around both is %s", (_, closed) => {
    const layout = stubLayout(OVERFLOWING);

    render(
      <div {...closed}>
        <Scroller />
      </div>,
    );
    scroller().innerHTML = LINK;
    layout.report();

    expect(scroller()).not.toHaveAttribute("tabindex");
  });

  test("reads again when what it holds changes", async () => {
    const layout = stubLayout(OVERFLOWING);

    render(<Scroller />);
    layout.report();
    await replaceContent(LINK);
    layout.report();

    expect(scroller()).not.toHaveAttribute("tabindex");
  });

  test("keeps the stop while it has the focus", async () => {
    const layout = stubLayout(OVERFLOWING);

    render(<Scroller />);
    layout.report();
    scroller().focus();
    await replaceContent(LINK);
    layout.report();

    expect(scroller()).toHaveFocus();
    expect(scroller()).toHaveAttribute("tabindex", "0");
  });

  test("passes the element to the given ref, and stops watching once it is gone", () => {
    const layout = stubLayout(OVERFLOWING);
    const ref = createRef<HTMLDivElement>();
    const { unmount } = render(<Scroller scrollerRef={ref} />);

    expect(ref.current).toBe(scroller());

    const read = vi.spyOn(Element.prototype, "scrollHeight", "get");

    unmount();
    layout.report();

    expect(ref.current).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });

  test("renders where there is no ResizeObserver", () => {
    const { unmount } = render(<Scroller />);

    expect(scroller()).not.toHaveAttribute("tabindex");
    expect(unmount).not.toThrow();
  });
});
