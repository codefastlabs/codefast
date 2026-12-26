import { cleanup, fireEvent, render } from "@testing-library/react";
import { act, createRef, useEffect, useLayoutEffect } from "react";
import type { RefObject } from "react";

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
} from "#components/message-scroller";
import type { MessageScrollerDefaultScrollPosition, MessageScrollerScrollable } from "#components/message-scroller";
import { LANDING_FRAMES } from "#lib/message-scroller/types";
import { createDomRect } from "#tests/unit/support/dom-rect";
import { stubReducedMotion } from "#tests/unit/support/reduced-motion";

// jsdom has no layout, so this harness fakes it: element heights come from
// data-test-height, rects and scroll math are derived from them, and rAF runs
// on fake timers so the frame-coalesced resize/commit paths are exercised.

const VIEWPORT_HEIGHT = 100;

interface TestMessage {
  hasMessageId?: boolean | undefined;
  height?: number | undefined;
  id: string;
  isScrollAnchor?: boolean | undefined;
}

type ScrollCommands = ReturnType<typeof useMessageScroller>;

interface TestScrollerOptions {
  autoScroll?: boolean | undefined;
  commandsRef?: RefObject<ScrollCommands | null> | undefined;
  defaultScrollPosition?: MessageScrollerDefaultScrollPosition | undefined;
  isStrict?: boolean | undefined;
  jumpTo?: string | undefined;
  messages: Array<TestMessage>;
  preserveScrollOnPrepend?: boolean | undefined;
  viewportHeight?: number | undefined;
}

interface TestScrollerProps extends TestScrollerOptions {
  stateRef: RefObject<MessageScrollerScrollable | null>;
}

let resizeObservers: Array<TestResizeObserver> = [];
let originalRequestAnimationFrame: typeof window.requestAnimationFrame;
let originalCancelAnimationFrame: typeof window.cancelAnimationFrame;
let originalResizeObserver: typeof window.ResizeObserver | undefined;
let originalGetBoundingClientRect: typeof HTMLElement.prototype.getBoundingClientRect;
let originalScrollTo: typeof HTMLElement.prototype.scrollTo;

class TestResizeObserver {
  private readonly callback: ResizeObserverCallback;
  private readonly elements = new Set<Element>();

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    resizeObservers.push(this);
  }

  disconnect(): void {
    this.elements.clear();
    resizeObservers = resizeObservers.filter((observer) => observer !== this);
  }

  has(element: Element): boolean {
    return this.elements.has(element);
  }

  observe(element: Element): void {
    this.elements.add(element);
    window.requestAnimationFrame(() => {
      this.trigger();
    });
  }

  trigger(): void {
    this.callback([], this);
  }

  unobserve(element: Element): void {
    this.elements.delete(element);
  }
}

function getMessageElements(content: HTMLElement): Array<HTMLElement> {
  return [...content.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child.dataset.testid === "message",
  );
}

function getElementHeight(element: HTMLElement): number {
  return Number(element.dataset.testHeight ?? 0);
}

function getContentHeight(element: HTMLElement): number {
  const content =
    element.dataset.testid === "content" ? element : element.querySelector<HTMLElement>("[data-testid=content]");

  if (!content) {
    return 0;
  }

  const messagesHeight = getMessageElements(content).reduce((height, message) => height + getElementHeight(message), 0);
  const spacer = content.querySelector<HTMLElement>("[data-message-scroller-spacer]");
  const spacerHeight = spacer && !spacer.hidden ? Number.parseFloat(spacer.style.height) || 0 : 0;

  return messagesHeight + spacerHeight;
}

function getElementOffset(content: HTMLElement, element: HTMLElement): number {
  let offset = 0;

  for (const message of getMessageElements(content)) {
    if (message === element) {
      return offset;
    }

    offset += getElementHeight(message);
  }

  return offset;
}

function getTestRect(element: HTMLElement): DOMRect {
  const viewport =
    element.dataset.testid === "viewport"
      ? element
      : (element.closest("[data-testid=scroller]")?.querySelector<HTMLElement>("[data-testid=viewport]") ?? null);

  if (element.dataset.testid === "viewport") {
    return createDomRect(0, element.clientHeight);
  }

  if (!viewport) {
    return createDomRect(0, 0);
  }

  if (element.dataset.testid === "content") {
    return createDomRect(-viewport.scrollTop, getContentHeight(element));
  }

  if (element.dataset.testid === "message") {
    const content = element.parentElement as HTMLElement;

    return createDomRect(getElementOffset(content, element) - viewport.scrollTop, getElementHeight(element));
  }

  return createDomRect(0, 0);
}

beforeEach(() => {
  resizeObservers = [];

  // Captured before the fake timers install, so the restore in afterEach puts
  // back the real environment rather than sinon's fakes.
  originalRequestAnimationFrame = window.requestAnimationFrame;
  originalCancelAnimationFrame = window.cancelAnimationFrame;
  originalResizeObserver = window.ResizeObserver;
  // oxlint-disable-next-line unbound-method -- saving the original for restore, never calling it unbound
  originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
  // oxlint-disable-next-line unbound-method -- saving the original for restore, never calling it unbound
  originalScrollTo = HTMLElement.prototype.scrollTo;

  vi.useFakeTimers();

  window.requestAnimationFrame = (callback) =>
    window.setTimeout(() => {
      callback(performance.now());
    }, 16);
  window.cancelAnimationFrame = (handle) => {
    window.clearTimeout(handle);
  };
  window.ResizeObserver = TestResizeObserver;

  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return getElementHeight(this);
    },
  });

  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get(this: HTMLElement) {
      if (this.dataset.testid === "viewport" || this.dataset.testid === "content") {
        return getContentHeight(this);
      }

      return this.clientHeight;
    },
  });

  HTMLElement.prototype.scrollTo = function scrollTo(
    this: HTMLElement,
    optionsOrX?: ScrollToOptions | number,
    y?: number,
  ) {
    const top = typeof optionsOrX === "number" ? y : optionsOrX?.top;

    if (typeof top === "number") {
      this.scrollTop = Math.max(0, top);
    }
  };

  HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return getTestRect(this);
  };
});

afterEach(() => {
  // Unmount here, before the restores, so component teardown still runs under
  // the mocked timers and geometry (RTL's own auto-cleanup would run after).
  cleanup();

  window.requestAnimationFrame = originalRequestAnimationFrame;
  window.cancelAnimationFrame = originalCancelAnimationFrame;
  window.ResizeObserver = originalResizeObserver as typeof ResizeObserver;
  HTMLElement.prototype.getBoundingClientRect = originalGetBoundingClientRect;
  HTMLElement.prototype.scrollTo = originalScrollTo;
  // Remove the own descriptors so the prototype chain's originals apply again.
  delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
  delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;

  vi.useRealTimers();
});

async function flushAnimationFrames(count = 4): Promise<void> {
  for (let index = 0; index < count; index++) {
    await vi.advanceTimersByTimeAsync(20);
  }
}

async function triggerResize(element: Element): Promise<void> {
  await act(async () => {
    for (const observer of resizeObservers) {
      if (observer.has(element)) {
        observer.trigger();
      }
    }

    await flushAnimationFrames();
  });
}

function ScrollableProbe({ stateRef }: { stateRef: RefObject<MessageScrollerScrollable | null> }) {
  const scrollable = useMessageScrollerScrollable();

  useEffect(() => {
    stateRef.current = scrollable;
  });

  return null;
}

function CommandsProbe({ commandsRef }: { commandsRef: RefObject<ScrollCommands | null> }) {
  const commands = useMessageScroller();

  useEffect(() => {
    commandsRef.current = commands;
  });

  return null;
}

// An app that goes to a message from an effect of the commit that adds it, before the list has seen the new row.
function JumpProbe({ messageId }: { messageId: string }) {
  const { scrollToMessage } = useMessageScroller();

  useLayoutEffect(() => {
    scrollToMessage(messageId);
  }, [messageId, scrollToMessage]);

  return null;
}

function TestScroller({
  autoScroll = false,
  commandsRef,
  defaultScrollPosition = "end",
  jumpTo,
  messages,
  preserveScrollOnPrepend = true,
  stateRef,
  viewportHeight = VIEWPORT_HEIGHT,
}: TestScrollerProps) {
  return (
    <MessageScrollerProvider autoScroll={autoScroll} defaultScrollPosition={defaultScrollPosition}>
      <MessageScroller data-testid="scroller">
        <MessageScrollerViewport
          data-testid="viewport"
          data-test-height={viewportHeight}
          preserveScrollOnPrepend={preserveScrollOnPrepend}
        >
          <MessageScrollerContent data-testid="content">
            {messages.map((message) => (
              <MessageScrollerItem
                key={message.id}
                data-testid="message"
                data-test-height={message.height ?? 40}
                isScrollAnchor={message.isScrollAnchor ?? false}
                {...(message.hasMessageId === false ? {} : { messageId: message.id })}
              >
                {message.id}
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton data-testid="button" />
        <ScrollableProbe stateRef={stateRef} />
        {commandsRef ? <CommandsProbe commandsRef={commandsRef} /> : null}
        {jumpTo ? <JumpProbe messageId={jumpTo} /> : null}
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

function queryElement<Result extends HTMLElement>(container: HTMLElement, selector: string): Result {
  const element = container.querySelector<Result>(selector);

  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }

  return element;
}

async function renderScroller(options: TestScrollerOptions) {
  const stateRef = createRef<MessageScrollerScrollable | null>();
  let currentOptions = options;
  const view = render(<TestScroller {...currentOptions} stateRef={stateRef} />, {
    reactStrictMode: options.isStrict ?? false,
  });

  await act(async () => {
    await flushAnimationFrames();
  });

  return {
    button: () => queryElement<HTMLButtonElement>(view.container, "[data-testid=button]"),
    content: () => queryElement<HTMLDivElement>(view.container, "[data-testid=content]"),
    message: (messageId: string) => queryElement<HTMLDivElement>(view.container, `[data-message-id="${messageId}"]`),
    // The room kept below a turn, so its reply can come in without moving it.
    room: () => {
      const spacer = queryElement<HTMLDivElement>(view.container, "[data-message-scroller-spacer]");

      return spacer.hidden ? 0 : Number.parseFloat(spacer.style.height);
    },
    rerender: async (messages: Array<TestMessage>, nextOptions: Omit<TestScrollerOptions, "messages"> = {}) => {
      currentOptions = { ...currentOptions, ...nextOptions, messages };
      view.rerender(<TestScroller {...currentOptions} stateRef={stateRef} />);

      await act(async () => {
        await flushAnimationFrames();
      });
    },
    state: () => {
      if (!stateRef.current) {
        throw new Error("MessageScroller state was not captured.");
      }

      return stateRef.current;
    },
    viewport: () => queryElement<HTMLDivElement>(view.container, "[data-testid=viewport]"),
  };
}

describe("useMessageScrollerController follow mode", () => {
  test("opens at the end and follows appends with autoScroll", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);

    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 80 },
    ]);

    expect(rendered.viewport().scrollTop).toBe(220);
  });

  test("holds a newly appended anchor at the reading line while the reply streams with autoScroll", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);

    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 40, isScrollAnchor: true },
    ]);

    expect(rendered.viewport().scrollTop).toBe(176);
    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);

    // The anchored turn was placed with no tail spacer (the content already
    // fills the viewport), so growth must keep holding it at the reading line
    // instead of yanking the reader to the live edge.
    rendered.message("message-4").dataset.testHeight = "160";
    await triggerResize(rendered.content());

    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);
  });

  test("hands off from the anchor hold to following once the streamed reply fills the viewport", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);

    // The submitted turn anchors at the reading line with tail spacer room
    // below for the reply to stream into.
    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 20, isScrollAnchor: true },
    ]);

    expect(rendered.viewport().scrollTop).toBe(176);
    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);

    // The reply streams in below the anchor. While it still fits in the
    // spacer room the anchor holds and following stays off.
    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 20, isScrollAnchor: true },
      { id: "message-5", height: 8 },
    ]);
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(176);
    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);

    // Growth past the spacer means the reply has filled the viewport and the
    // reader is at the live edge, so autoScroll takes over from the anchor.
    rendered.message("message-5").dataset.testHeight = "60";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(220);
    expect(rendered.state().following).toBe(true);

    // Follow-output stays engaged for the rest of the stream.
    rendered.message("message-5").dataset.testHeight = "100";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(260);
    expect(rendered.state().following).toBe(true);
  });

  test("keeps the anchor hold when the viewport shrinks and consumes the spacer", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 20, isScrollAnchor: true },
    ]);

    expect(rendered.viewport().scrollTop).toBe(176);
    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);

    // A viewport shrink (keyboard, resize) consumes the spacer without any
    // reply growth; the reader is still mid-read, so the hold must survive.
    rendered.viewport().dataset.testHeight = "80";
    await triggerResize(rendered.viewport());

    expect(rendered.viewport().scrollTop).toBe(176);
    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);
    expect(rendered.state().following).toBe(false);
  });

  test("keeps following when a state commit sees growth before the coalesced resize handler", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);

    // Let the opening scroll-to-end settle so the autoscrolling flag clears.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    // A scroll event commits while a streamed chunk has grown content past the
    // live edge but before the resize pass catches follow up: the reader did
    // not move, so follow must hold and the end button must stay quiet.
    rendered.message("message-3").dataset.testHeight = "160";
    await act(async () => {
      rendered.viewport().dispatchEvent(new Event("scroll", { bubbles: true }));
    });

    expect(rendered.state().following).toBe(true);
    expect(rendered.state().end).toBe(true);
    expect(rendered.button().dataset.active).toBe("false");

    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(220);
    expect(rendered.state().following).toBe(true);
  });

  test("releases follow and activates the button when the reader scrolls up", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);

    // Let the opening scroll-to-end settle so the autoscrolling flag clears.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    rendered.viewport().scrollTop = 60;
    await act(async () => {
      rendered.viewport().dispatchEvent(new Event("scroll", { bubbles: true }));
    });

    expect(rendered.state().following).toBe(false);
    expect(rendered.state().end).toBe(true);
    expect(rendered.button().dataset.active).toBe("true");

    // Later appends must leave the released reader where they are.
    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 80 },
    ]);

    expect(rendered.viewport().scrollTop).toBe(60);
  });

  test("releases follow when the scroll up lands inside the autoscrolling window", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    // A streamed chunk re-engages the autoscrolling suppression window.
    rendered.message("message-3").dataset.testHeight = "160";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(220);

    // The reader scrolls up before the window clears: those commits are
    // suppressed but must not consume the release evidence, so the clearing
    // commit still releases follow.
    rendered.viewport().scrollTop = 100;
    await act(async () => {
      rendered.viewport().dispatchEvent(new Event("scroll", { bubbles: true }));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(rendered.state().following).toBe(false);
    expect(rendered.state().end).toBe(true);
    expect(rendered.button().dataset.active).toBe("true");
  });

  test("releases follow and surfaces the gap when autoScroll turns off", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    expect(rendered.viewport().scrollTop).toBe(140);
    expect(rendered.state().following).toBe(true);

    // The prop flips off while the reader sits at the bottom: follow must drop
    // so a later append opens a real gap the button can advertise.
    await rendered.rerender(
      [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
        { id: "message-4", height: 80 },
      ],
      { autoScroll: false },
    );

    expect(rendered.state().following).toBe(false);
    expect(rendered.viewport().scrollTop).toBe(140);
    expect(rendered.state().end).toBe(true);
    expect(rendered.button().dataset.active).toBe("true");
  });

  test("re-arms follow after the anchored turn unmounts", async () => {
    const rendered = await renderScroller({
      autoScroll: true,
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "message-3", height: 80 },
      ],
    });

    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-4", height: 20, isScrollAnchor: true },
    ]);

    expect(rendered.message("message-4").getBoundingClientRect().top).toBe(64);

    // The anchored turn is removed (regenerate/delete) while the hold is live.
    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
    ]);
    await triggerResize(rendered.content());

    // The hold dropped rather than sticking, so parking at the live edge
    // re-arms follow and the next append is chased.
    rendered.viewport().scrollTop = 140;
    await act(async () => {
      rendered.viewport().dispatchEvent(new Event("scroll", { bubbles: true }));
    });

    await rendered.rerender([
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
      { id: "message-5", height: 80 },
    ]);

    expect(rendered.viewport().scrollTop).toBe(220);
    expect(rendered.state().following).toBe(true);
  });
});

describe("useMessageScrollerController rows that are swapped", () => {
  // The reader's own messages are anchors, and none of them came in while the list was open.
  const history = [
    { height: 80, id: "message-1" },
    { height: 80, id: "message-2", isScrollAnchor: true },
    { height: 80, id: "message-3" },
  ];
  const typing = { height: 8, id: "typing" };
  const reply = { height: 12, id: "reply" };
  const question = { height: 20, id: "question", isScrollAnchor: true };
  const savedQuestion = { ...question, id: "question-saved" };

  test.each([{ autoScroll: false }, { autoScroll: true }])(
    "stays where the reader is when a reply takes the place of typing, with autoScroll $autoScroll",
    async ({ autoScroll }) => {
      const rendered = await renderScroller({ autoScroll, messages: [...history, typing] });

      fireEvent.wheel(rendered.viewport());
      rendered.viewport().scrollTop = 50;
      fireEvent.scroll(rendered.viewport());
      await rendered.rerender([...history, reply]);

      expect(rendered.viewport().scrollTop).toBe(50);
    },
  );

  test("stays at the end it follows when a reply takes the place of typing", async () => {
    const rendered = await renderScroller({ autoScroll: true, messages: [...history, typing] });

    await rendered.rerender([...history, reply]);

    expect(rendered.viewport().scrollTop).toBe(152);
    expect(rendered.state().following).toBe(true);
  });

  test("brings a question that takes the place of typing to the reading line", async () => {
    const rendered = await renderScroller({ autoScroll: true, messages: [...history, typing] });

    await rendered.rerender([...history, question]);

    expect(rendered.message("question").getBoundingClientRect().top).toBe(64);
  });

  test("brings a new turn to the reading line above a typing row without an id", async () => {
    const typingWithoutId = { ...typing, hasMessageId: false };
    const rendered = await renderScroller({ autoScroll: true, messages: [...history, typingWithoutId] });

    await rendered.rerender([...history, question, typingWithoutId]);

    expect(rendered.message("question").getBoundingClientRect().top).toBe(64);
  });

  test.each([
    { below: typing, name: "alone" },
    { below: reply, name: "with its reply" },
  ])("holds a question on that gets its real id $name", async ({ below }) => {
    const rendered = await renderScroller({ autoScroll: true, messages: history });

    await rendered.rerender([...history, question, typing]);
    await rendered.rerender([...history, savedQuestion, below]);

    expect(rendered.message("question-saved").getBoundingClientRect().top).toBe(64);

    // Still held, and not only left where it was.
    rendered.message("message-1").dataset.testHeight = "100";
    await triggerResize(rendered.content());

    expect(rendered.message("question-saved").getBoundingClientRect().top).toBe(64);
  });

  test("does not go back to a question that gets its real id once the reader has left it", async () => {
    const rendered = await renderScroller({ autoScroll: true, messages: history });

    await rendered.rerender([...history, question, typing]);
    fireEvent.wheel(rendered.viewport());
    rendered.viewport().scrollTop = 50;
    fireEvent.scroll(rendered.viewport());
    await rendered.rerender([...history, savedQuestion, reply]);

    expect(rendered.viewport().scrollTop).toBe(50);
  });
});

describe("useMessageScrollerController room below a turn", () => {
  const viewportHeight = 300;
  const history = Array.from({ length: 5 }, (_, index) => ({ height: 80, id: `message-${index + 1}` }));
  const question = { height: 20, id: "question", isScrollAnchor: true };
  const typing = { height: 40, id: "typing" };

  async function renderHeldTurn(autoScroll = true) {
    const commandsRef = createRef<ScrollCommands | null>();
    const rendered = await renderScroller({ autoScroll, commandsRef, messages: history, viewportHeight });

    await rendered.rerender([...history, question, typing]);

    return { ...rendered, commands: () => commandsRef.current };
  }

  test("makes up at once for a row that goes away", async () => {
    const rendered = await renderHeldTurn();

    expect(rendered.viewport().scrollTop).toBe(336);
    expect(rendered.room()).toBe(176);

    await rendered.rerender([...history, question]);

    expect(rendered.viewport().scrollTop).toBe(336);
    expect(rendered.room()).toBe(216);
  });

  test("goes away with the turn", async () => {
    const rendered = await renderHeldTurn();

    await rendered.rerender(history);

    expect(rendered.room()).toBe(0);
  });

  test.each([{ autoScroll: false }, { autoScroll: true }])(
    "fills up under a reader who has scrolled a little, with autoScroll $autoScroll",
    async ({ autoScroll }) => {
      const rendered = await renderHeldTurn(autoScroll);

      fireEvent.wheel(rendered.viewport());
      rendered.viewport().scrollTop = 316;
      fireEvent.scroll(rendered.viewport());

      for (const [height, room] of [
        [100, 96],
        [180, 16],
      ] as const) {
        rendered.message("typing").dataset.testHeight = String(height);
        await triggerResize(rendered.content());

        expect(rendered.viewport().scrollTop).toBe(316);
        expect(rendered.room()).toBe(room);
        expect(rendered.state().following).toBe(false);
      }

      rendered.message("typing").dataset.testHeight = "260";
      await triggerResize(rendered.content());

      expect(rendered.viewport().scrollTop).toBe(autoScroll ? 380 : 316);
      expect(rendered.room()).toBe(0);
      expect(rendered.state()).toMatchObject({ end: !autoScroll, following: autoScroll });
    },
  );

  test("does not take a reader along who has gone further up", async () => {
    const rendered = await renderHeldTurn();

    fireEvent.wheel(rendered.viewport());
    rendered.viewport().scrollTop = 40;
    fireEvent.scroll(rendered.viewport());
    rendered.message("typing").dataset.testHeight = "260";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(40);
    expect(rendered.room()).toBe(0);
    expect(rendered.state().following).toBe(false);
  });

  // The scrollbar, the Tab key and a search in the page send no wheel, touch or scroll key, only the scroll event.
  test("lets go of the turn when the view moves away from it by a scroll event alone", async () => {
    const rendered = await renderHeldTurn();

    rendered.viewport().scrollTop = 180;
    fireEvent.scroll(rendered.viewport());
    rendered.message("typing").dataset.testHeight = "60";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(180);
  });

  test("follows again when the reader takes the scrollbar to the end after a jump", async () => {
    const rendered = await renderHeldTurn();

    await act(async () => {
      rendered.commands()?.scrollToMessage("message-1");
      await flushAnimationFrames(2 * LANDING_FRAMES);
    });

    expect(rendered.viewport().scrollTop).toBe(0);

    rendered.viewport().scrollTop = 160;
    await act(async () => {
      fireEvent.scroll(rendered.viewport());
    });

    expect(rendered.state()).toMatchObject({ end: false, following: true });
  });

  test("keeps the turn when the browser cuts the view back to a shorter end", async () => {
    const rendered = await renderHeldTurn();

    rendered.message("typing").dataset.testHeight = "0";
    rendered.viewport().scrollTop = 296;
    fireEvent.scroll(rendered.viewport());
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(336);
  });

  test("keeps the turn when the browser moves the view along with rows that grow above it", async () => {
    const rendered = await renderHeldTurn();

    rendered.message("message-1").dataset.testHeight = "110";
    rendered.viewport().scrollTop = 366;
    fireEvent.scroll(rendered.viewport());
    rendered.message("message-1").dataset.testHeight = "130";
    await triggerResize(rendered.content());

    expect(rendered.message("question").getBoundingClientRect().top).toBe(64);
  });

  test("keeps the turn while a stylesheet's smooth scroll brings it in", async () => {
    const rendered = await renderScroller({ autoScroll: true, messages: history, viewportHeight });
    const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(() => {});

    await rendered.rerender([...history, question, typing]);

    for (const scrollTop of [160, 250, 336]) {
      rendered.viewport().scrollTop = scrollTop;
      fireEvent.scroll(rendered.viewport());
    }

    scrollTo.mockRestore();
    rendered.message("message-1").dataset.testHeight = "110";
    await triggerResize(rendered.content());

    expect(rendered.message("question").getBoundingClientRect().top).toBe(64);
  });
});

describe("useMessageScrollerController older messages", () => {
  const loadMore = { hasMessageId: false, height: 30, id: "load-more" };
  const older = [
    { height: 80, id: "older-1" },
    { height: 80, id: "older-2", isScrollAnchor: true },
  ];
  // The reader's own messages are anchors, and none of them came in while the list was open.
  const recent = [
    { height: 80, id: "message-1" },
    { height: 80, id: "message-2", isScrollAnchor: true },
    { height: 80, id: "message-3" },
    { height: 80, id: "message-4", isScrollAnchor: true },
  ];

  // jsdom keeps no place of its own, as Chrome does once the list is scrolled.
  test.each([
    { above: [], from: 0, name: "at the top", stays: [] },
    { above: [], from: 50, name: "scrolled", stays: [] },
    { above: [loadMore], from: 0, name: "at the top, under a row that stays first", stays: [loadMore] },
    { above: [loadMore], from: 50, name: "scrolled, under a row that stays first", stays: [loadMore] },
    { above: [loadMore], from: 0, name: "at the top, under a row that goes away", stays: [] },
    { above: [loadMore], from: 50, name: "scrolled, under a row that goes away", stays: [] },
  ])("keeps the message the reader is on in place: $name", async ({ above, from, stays }) => {
    const rendered = await renderScroller({ defaultScrollPosition: "start", messages: [...above, ...recent] });

    if (from > 0) {
      rendered.viewport().scrollTop = from;
      fireEvent.scroll(rendered.viewport());
    }

    const place = rendered.message("message-1").getBoundingClientRect().top;

    await rendered.rerender([...stays, ...older, ...recent]);

    expect(rendered.message("message-1").getBoundingClientRect().top).toBe(place);
  });

  test("leaves the view where the reader has just scrolled it when a message comes in below", async () => {
    const rendered = await renderScroller({ defaultScrollPosition: "start", messages: recent });

    // The browser moves the view first, and reports the scroll after.
    rendered.viewport().scrollTop = 50;
    await rendered.rerender([...recent, { height: 40, id: "message-5" }]);

    expect(rendered.viewport().scrollTop).toBe(50);
  });

  test.each([
    { above: [], name: "above the first row" },
    { above: [loadMore], name: "under a row that stays first" },
  ])("leaves the place to the browser without preserveScrollOnPrepend: $name", async ({ above }) => {
    const rendered = await renderScroller({
      defaultScrollPosition: "start",
      // Without a turn of the reader's own, which the list would go to.
      messages: [...above, { height: 80, id: "message-1" }, { height: 80, id: "message-3" }],
      preserveScrollOnPrepend: false,
    });

    await rendered.rerender([
      ...above,
      { height: 80, id: "older-1" },
      { height: 80, id: "message-1" },
      { height: 80, id: "message-3" },
    ]);

    expect(rendered.viewport().scrollTop).toBe(0);
  });

  test.each([
    { above: [loadMore], jumpTo: undefined, name: "below them", older: [] },
    { above: [loadMore], jumpTo: "message-5", name: "that the app goes to from the same commit", older: [] },
    { above: [loadMore], jumpTo: undefined, name: "that comes in with older messages", older },
    { above: [], jumpTo: undefined, name: "that comes in with older messages at the very top", older },
  ])("brings a new turn to the reading line: one $name", async ({ above, jumpTo, older: rowsAbove }) => {
    const rendered = await renderScroller({ messages: [...above, ...recent] });

    await rendered.rerender(
      [...above, ...rowsAbove, ...recent, { height: 40, id: "message-5", isScrollAnchor: true }],
      {
        jumpTo,
      },
    );

    expect(rendered.message("message-5").getBoundingClientRect().top).toBe(64);
  });

  test.each([
    { above: [loadMore], jumpTo: "older-1" },
    { above: [loadMore], jumpTo: "message-1" },
    { above: [], jumpTo: "older-1" },
    { above: [], jumpTo: "message-1" },
  ])(
    "leaves the view on $jumpTo when the app goes there from the commit that brings the older messages in, under $above.length rows that stay",
    async ({ above, jumpTo }) => {
      const rendered = await renderScroller({ messages: [...above, ...recent] });

      await rendered.rerender([...above, ...older, ...recent], { jumpTo });

      expect(rendered.message(jumpTo).getBoundingClientRect().top).toBe(0);
    },
  );
});

describe("useMessageScrollerController default scroll position", () => {
  test("re-applies the initial jump when defaultScrollPosition changes", async () => {
    const messages = [
      { id: "message-1", height: 80 },
      { id: "message-2", height: 80 },
      { id: "message-3", height: 80 },
    ];
    const rendered = await renderScroller({ defaultScrollPosition: "end", messages });

    expect(rendered.viewport().scrollTop).toBe(140);

    await rendered.rerender(messages, { defaultScrollPosition: "start" });

    expect(rendered.viewport().scrollTop).toBe(0);

    await rendered.rerender(messages, { defaultScrollPosition: "end" });

    expect(rendered.viewport().scrollTop).toBe(140);
  });

  test.each([
    { place: "its line when it does not end in view from there", replyHeight: 40, scrollTop: 96, viewportHeight: 100 },
    { place: "the end when it does", replyHeight: 40, scrollTop: 80, viewportHeight: 150 },
    { place: "the end when it just does", replyHeight: 6, scrollTop: 96, viewportHeight: 100 },
  ])("opens at the last turn, with $place", async ({ replyHeight, scrollTop, viewportHeight }) => {
    const rendered = await renderScroller({
      defaultScrollPosition: "last-anchor",
      messages: [
        { id: "message-1", height: 80 },
        { id: "message-2", height: 80 },
        { id: "question", height: 30, isScrollAnchor: true },
        { id: "reply", height: replyHeight },
      ],
      viewportHeight,
    });

    // A server's list opens in CSS, which knows the line but not where the turn ends, so the script goes by the line too.
    expect(rendered.viewport().scrollTop).toBe(scrollTop);
    expect(rendered.room()).toBe(0);
  });
});

describe("useMessageScrollerController landing on rows that get their height late", () => {
  const ESTIMATED_HEIGHT = 40;
  const DRAWN_HEIGHT = 150;
  const lastIndex = 11;
  const maxScrollTop = (viewport: HTMLElement): number => viewport.scrollHeight - viewport.clientHeight;
  const estimatedMessages = Array.from({ length: lastIndex + 1 }, (_, index) => ({
    id: `message-${index}`,
    height: ESTIMATED_HEIGHT,
  }));

  // Stands in for lazy images: a row takes its real height once it is in or near view, and keeps it.
  async function drawRowsInView(rendered: Awaited<ReturnType<typeof renderScroller>>): Promise<void> {
    for (let pass = 0; pass < 8; pass++) {
      const undrawnRows = getMessageElements(rendered.content()).filter((element) => {
        const { bottom, top } = element.getBoundingClientRect();

        return getElementHeight(element) === ESTIMATED_HEIGHT && bottom > -VIEWPORT_HEIGHT && top < 2 * VIEWPORT_HEIGHT;
      });

      if (undrawnRows.length === 0) {
        return;
      }

      for (const element of undrawnRows) {
        element.dataset.testHeight = String(DRAWN_HEIGHT);
      }

      await act(async () => {
        for (const observer of resizeObservers) {
          observer.trigger();
        }

        await flushAnimationFrames(1);
      });
    }
  }

  async function renderWithCommands(options: Omit<TestScrollerOptions, "messages"> & Partial<TestScrollerOptions>) {
    const commandsRef = createRef<ScrollCommands | null>();
    const rendered = await renderScroller({ commandsRef, messages: estimatedMessages, ...options });

    return { ...rendered, commands: () => commandsRef.current };
  }

  test("opens at the end without autoScroll", async () => {
    const rendered = await renderWithCommands({ defaultScrollPosition: "end" });

    await drawRowsInView(rendered);

    expect(rendered.viewport().scrollTop).toBe(maxScrollTop(rendered.viewport()));
    expect(rendered.state()).toMatchObject({ end: false, following: false });
  });

  test("opens at the last anchor when its reply turns out taller than the view", async () => {
    const rendered = await renderWithCommands({
      defaultScrollPosition: "last-anchor",
      messages: estimatedMessages.map((message, index) => ({ ...message, isScrollAnchor: index === lastIndex - 1 })),
      viewportHeight: DRAWN_HEIGHT,
    });

    expect(rendered.viewport().scrollTop).toBe(maxScrollTop(rendered.viewport()));

    await drawRowsInView(rendered);

    // The default `scrollPreviousItemPeek` leaves the previous row showing above the anchor.
    expect(rendered.message(`message-${lastIndex - 1}`).getBoundingClientRect().top).toBe(64);
  });

  test.each([
    { align: "start", offset: 0 },
    { align: "center", offset: (VIEWPORT_HEIGHT - DRAWN_HEIGHT) / 2 },
    { align: "end", offset: VIEWPORT_HEIGHT - DRAWN_HEIGHT },
    { align: "nearest", offset: 0 },
  ] as const)("scrolls a message to its $align", async ({ align, offset }) => {
    const rendered = await renderWithCommands({ defaultScrollPosition: "end" });

    await drawRowsInView(rendered);
    await act(async () => {
      rendered.commands()?.scrollToMessage("message-5", { align });
      await flushAnimationFrames(1);
    });
    await drawRowsInView(rendered);

    expect(rendered.message("message-5").getBoundingClientRect().top).toBe(offset);
  });

  test.each([{ autoScroll: false }, { autoScroll: true }])(
    "lets a smooth scroll travel before it corrects the landing, with autoScroll $autoScroll",
    async ({ autoScroll }) => {
      const rendered = await renderWithCommands({ autoScroll, defaultScrollPosition: "end" });
      const viewport = rendered.viewport();

      await act(async () => {
        rendered.commands()?.scrollToStart();
        await flushAnimationFrames(1);
      });

      const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(function scrollTo(
        this: HTMLElement,
        options?: ScrollToOptions | number,
      ) {
        // jsdom does not animate: a smooth scroll stays put until the test moves it.
        if (typeof options === "object" && options.behavior !== "smooth") {
          this.scrollTop = options.top ?? 0;
        }
      });

      await act(async () => {
        rendered.button().click();
        await flushAnimationFrames(1);
      });

      const aimedScrollTop = maxScrollTop(viewport);

      // Longer than `AUTOSCROLLING_CLEAR_DELAY`, past which a scroll up can read as the reader's.
      for (const share of [0.1, 0.25, 0.5, 0.75, 1]) {
        viewport.scrollTop = aimedScrollTop * share;
        fireEvent.scroll(viewport);
        await drawRowsInView(rendered);
        await act(async () => {
          await flushAnimationFrames(3);
        });

        expect(rendered.state().following).toBe(autoScroll);
      }

      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(viewport.scrollTop).toBe(aimedScrollTop);
      expect(maxScrollTop(viewport)).toBeGreaterThan(aimedScrollTop);

      // Standing still for a while is what tells that the scroll has arrived.
      await act(async () => {
        await flushAnimationFrames(LANDING_FRAMES);
      });
      await drawRowsInView(rendered);

      expect(viewport.scrollTop).toBe(maxScrollTop(viewport));
      expect(rendered.state()).toMatchObject({ end: false, following: autoScroll });
    },
  );

  test("settles under StrictMode, which replays the effects", async () => {
    const rendered = await renderWithCommands({ defaultScrollPosition: "end", isStrict: true });

    await drawRowsInView(rendered);

    expect(rendered.viewport().scrollTop).toBe(maxScrollTop(rendered.viewport()));

    await act(async () => {
      await flushAnimationFrames(2 * LANDING_FRAMES);
    });

    rendered.message(`message-${lastIndex}`).dataset.testHeight = "400";
    await triggerResize(rendered.content());

    expect(rendered.state().end).toBe(true);
  });

  // A press on the scrollbar sends no wheel, touch or key event, only the pointer one.
  test.each(["wheel", "touchMove", "pointerDown"] as const)("gives way to the reader's %s at once", async (gesture) => {
    const rendered = await renderWithCommands({ defaultScrollPosition: "end" });
    const viewport = rendered.viewport();

    fireEvent[gesture](viewport);
    viewport.scrollTop = 120;
    await drawRowsInView(rendered);

    expect(viewport.scrollTop).toBe(120);
  });

  test("leaves the view alone once it has landed", async () => {
    const rendered = await renderWithCommands({ defaultScrollPosition: "end" });

    await drawRowsInView(rendered);
    await act(async () => {
      await flushAnimationFrames(2 * LANDING_FRAMES);
    });

    const landedScrollTop = rendered.viewport().scrollTop;

    rendered.message(`message-${lastIndex}`).dataset.testHeight = "400";
    await triggerResize(rendered.content());

    expect(rendered.viewport().scrollTop).toBe(landedScrollTop);
    expect(rendered.state().end).toBe(true);
  });
});

describe("useMessageScrollerController reduced motion", () => {
  const messages = [
    { id: "message-1", height: 80 },
    { id: "message-2", height: 80 },
    { id: "message-3", height: 80 },
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each([
    { behavior: "smooth", isReduced: false },
    { behavior: "instant", isReduced: true },
  ])("a smooth scroll is $behavior when less motion is asked for: $isReduced", async ({ behavior, isReduced }) => {
    stubReducedMotion(isReduced);

    const commandsRef = createRef<ScrollCommands | null>();
    const rendered = await renderScroller({ commandsRef, defaultScrollPosition: "start", messages });
    const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo");

    await act(async () => {
      rendered.button().click();
      await flushAnimationFrames();
    });

    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior }));
    expect(rendered.viewport().scrollTop).toBe(140);

    await act(async () => {
      commandsRef.current?.scrollToMessage("message-1", { behavior: "smooth" });
      await flushAnimationFrames();
    });

    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior }));
  });
});
