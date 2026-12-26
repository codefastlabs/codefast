import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactElement, RefCallback } from "react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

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
    return this.hasAttribute("data-message-id")
      ? createDomRect(-(this.closest("[role=region]")?.scrollTop ?? 0), ITEM_HEIGHT)
      : createDomRect(0, VIEWPORT_HEIGHT);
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

  describe("a ref of the caller's", () => {
    type RefProps = Readonly<
      Partial<Record<"button" | "content" | "frame" | "item" | "list", RefCallback<HTMLElement>>>
    >;

    function scrollerWith({ button, content, frame, item, list }: RefProps): ReactElement {
      return (
        <MessageScrollerProvider defaultScrollPosition="start">
          <MessageScroller ref={frame}>
            <MessageScrollerViewport ref={list}>
              <MessageScrollerContent ref={content}>
                <MessageScrollerItem ref={item} messageId="one">
                  Hello
                </MessageScrollerItem>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton ref={button} />
          </MessageScroller>
        </MessageScrollerProvider>
      );
    }

    test("on the frame leaves the frame its own, which says where the list can scroll", () => {
      const frame = createRef<HTMLDivElement>();

      stubTallMessage();
      render(
        <MessageScrollerProvider defaultScrollPosition="start">
          <MessageScroller ref={frame}>
            <MessageScrollerViewport>
              <MessageScrollerContent>
                <MessageScrollerItem messageId="one">Hello</MessageScrollerItem>
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>,
      );

      expect(frame.current).toHaveAttribute("data-scrollable", "end");
    });

    test.each(["button", "content", "frame", "item", "list"] as const)(
      "on the %s is cleaned up as the caller asks, not called with null",
      (part) => {
        const cleanUp = vi.fn();
        const ref = vi.fn(() => cleanUp);

        stubTallMessage();

        const { unmount } = render(scrollerWith({ [part]: ref }));

        expect(ref).toHaveBeenCalledWith(expect.any(HTMLElement));

        unmount();

        expect(cleanUp).toHaveBeenCalledTimes(ref.mock.calls.length);
        expect(ref).not.toHaveBeenCalledWith(null);
      },
    );
  });

  describe("a handler of the caller's on the list", () => {
    type ListHandlers = Pick<
      ComponentProps<typeof MessageScrollerViewport>,
      "onClickCapture" | "onKeyDown" | "onTouchMove" | "onWheel"
    >;

    /** Makes the gesture on a list that follows its end, and moves the view by so little that it is still the end. */
    function isFollowingAfter(gesture: (list: HTMLElement) => void, handlers: ListHandlers): boolean {
      stubTallMessage();
      render(
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport {...handlers}>
              <MessageScrollerContent>
                <MessageScrollerItem messageId="one">Hello</MessageScrollerItem>
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>,
      );

      const list = screen.getByRole("region", { name: "Messages" });
      const end = ITEM_HEIGHT - VIEWPORT_HEIGHT;

      list.scrollTop = end;
      fireEvent.scroll(list);
      gesture(list);
      list.scrollTop = end - 2;
      fireEvent.scroll(list);

      return list.hasAttribute("data-following");
    }

    test.each([
      ["onKeyDown", (list: HTMLElement) => fireEvent.keyDown(list, { key: "PageUp" })],
      ["onTouchMove", (list: HTMLElement) => fireEvent.touchMove(list, { touches: [{ clientY: 40 }] })],
      ["onWheel", (list: HTMLElement) => fireEvent.wheel(list, { deltaY: -40 })],
    ] as const)("%s runs first, and stops the list's own with preventDefault", (name, gesture) => {
      const handler = vi.fn();

      expect(isFollowingAfter(gesture, { [name]: handler })).toBe(false);
      expect(handler).toHaveBeenCalledTimes(1);

      cleanup();

      expect(isFollowingAfter(gesture, { [name]: (event: Event) => event.preventDefault() })).toBe(true);
    });

    test("onClickCapture runs on every press in the list", () => {
      const onClickCapture = vi.fn();

      isFollowingAfter((list) => fireEvent.click(list), { onClickCapture });

      expect(onClickCapture).toHaveBeenCalledTimes(1);
    });
  });

  describe("a list that comes from the server", () => {
    interface ServerListProps extends ComponentProps<typeof MessageScrollerProvider> {
      readonly listRef?: RefCallback<HTMLElement>;
    }

    function ServerList({ listRef, ...props }: ServerListProps): ReactElement {
      return (
        <MessageScrollerProvider {...props}>
          <MessageScrollerViewport ref={listRef}>
            <MessageScrollerContent style={{ padding: 12 }}>
              <MessageScrollerItem isScrollAnchor messageId="one">
                Hello
              </MessageScrollerItem>
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScrollerProvider>
      );
    }

    const getOpenings = () => [screen.getByRole("region"), screen.getByRole("log")].map((part) => part.dataset.opening);

    test.each([
      { defaultScrollPosition: undefined, opening: "end" },
      { defaultScrollPosition: "last-anchor", opening: "last-anchor" },
      { defaultScrollPosition: "start", opening: undefined },
    ] as const)(
      "says that it opens at its $opening until the script has it, for $defaultScrollPosition",
      async ({ defaultScrollPosition, opening }) => {
        const container = document.body.appendChild(document.createElement("div"));
        const onRecoverableError = vi.fn();

        onTestFinished(() => container.remove());

        const list = <ServerList {...(defaultScrollPosition && { defaultScrollPosition })} />;

        container.innerHTML = renderToString(list);

        expect(getOpenings()).toEqual([opening, opening]);

        const root = await act(() => hydrateRoot(container, list, { onRecoverableError }));

        expect(getOpenings()).toEqual([undefined, undefined]);
        expect(onRecoverableError).not.toHaveBeenCalled();

        act(() => root.unmount());
      },
    );

    test("tells the styles how far below the top of the view its last turn goes, beside the caller's own style", () => {
      const container = document.createElement("div");

      container.innerHTML = renderToString(
        <ServerList defaultScrollPosition="last-anchor" scrollMargin={8} scrollPreviousItemPeek={40} />,
      );

      const { style } = container.querySelector<HTMLElement>("[role=log]") ?? container;

      expect(style.getPropertyValue("--message-scroller-peek")).toBe("48px");
      expect(style.padding).toBe("12px");
    });

    test("has no such mark in a list the app draws in the browser, not even at first", () => {
      const openings: Array<string | undefined> = [];

      render(<ServerList listRef={(list) => void openings.push(list?.dataset.opening)} />);

      expect(openings).toEqual([undefined]);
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
