import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerVisibility,
} from "#primitives/message-scroller";
import type { MessageScrollerButtonProps } from "#primitives/message-scroller";
import { createDomRect } from "#tests/unit/support/dom-rect";
import { stubLayout } from "#tests/unit/support/layout";

const VIEWPORT_HEIGHT = 100;
const ITEM_HEIGHT = 300;

// One message three times as tall as the view: at the start, "Scroll to end" is on.
function stubTallMessage() {
  const scrollTo = vi.fn();

  stubLayout({ clientHeight: VIEWPORT_HEIGHT, scrollHeight: ITEM_HEIGHT });
  Element.prototype.scrollTo = scrollTo;
  onTestFinished(() => {
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function getBoundingClientRect(
    this: Element,
  ) {
    return createDomRect(0, this.hasAttribute("data-message-id") ? ITEM_HEIGHT : VIEWPORT_HEIGHT);
  });

  return scrollTo;
}

function VisibilityProbe() {
  useMessageScrollerVisibility();

  return null;
}

function renderScroller(buttonProps: MessageScrollerButtonProps = {}) {
  render(
    <MessageScrollerProvider defaultScrollPosition="start">
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent style={{ padding: 12 }}>
            <MessageScrollerItem messageId="one">Hello</MessageScrollerItem>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton {...buttonProps} />
        <input aria-label="Reply" />
        <VisibilityProbe />
      </MessageScroller>
    </MessageScrollerProvider>,
  );
}

const getEndButton = () => screen.getByRole("button", { name: "Scroll to end" });

describe("message scroller primitive", () => {
  test("names the part that is missing, for a hook, a part and an item alike", () => {
    const missing = /must be used within a MessageScrollerProvider/;

    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useMessageScroller())).toThrow(missing);
    expect(() => render(<MessageScroller />)).toThrow(missing);
    expect(() => render(<MessageScrollerItem />)).toThrow(missing);
  });

  describe("the scroll button", () => {
    test("gives its focus to the list it scrolls, before it hides", async () => {
      const user = userEvent.setup();
      const scrollTo = stubTallMessage();

      renderScroller();
      act(() => getEndButton().focus());
      await user.keyboard("{Enter}");

      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("region", { name: "Messages" })).toHaveFocus();
    });

    test("leaves the focus where the caller's onClick puts it", async () => {
      const user = userEvent.setup();

      stubTallMessage();
      renderScroller({ onClick: () => screen.getByRole("textbox", { name: "Reply" }).focus() });
      await user.click(getEndButton());

      expect(screen.getByRole("textbox", { name: "Reply" })).toHaveFocus();
    });

    test("runs the caller's onClick beside the scrolling, which it can stop", async () => {
      const user = userEvent.setup();
      const scrollTo = stubTallMessage();
      const onClick = vi.fn();

      renderScroller({ onClick });
      await user.click(getEndButton());

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(scrollTo).toHaveBeenCalledTimes(1);
    });

    test("stays where it is when the caller's onClick prevents the scrolling", async () => {
      const user = userEvent.setup();
      const scrollTo = stubTallMessage();

      renderScroller({ onClick: (event) => event.preventDefault() });
      await user.click(getEndButton());

      expect(scrollTo).not.toHaveBeenCalled();
      expect(getEndButton()).toHaveFocus();
    });
  });

  test("watches the rows below the line a new turn lands on, which the content's padding moves down", () => {
    const observerOptions: Array<IntersectionObserverInit> = [];

    stubTallMessage();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(_callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
          observerOptions.push(options);
        }

        disconnect(): void {}

        observe(): void {}

        unobserve(): void {}
      },
    );
    renderScroller();

    // 12px of padding, and the 64px of `scrollPreviousItemPeek`.
    expect(observerOptions).toEqual([expect.objectContaining({ rootMargin: "-76px 0px 0px 0px" })]);
  });
});
