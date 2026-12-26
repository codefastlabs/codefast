// @vitest-environment jsdom

import {
  getContentBottom,
  getElementScrollTop,
  getElementTop,
  getEndScrollTop,
  getLastScrollAnchor,
  getMessageScrollerItems,
  getMessageScrollerScrollable,
  getMessageScrollerVisibilityState,
  getNearestScrollAlign,
  getTurnChanges,
  hasFirstMessages,
  isLaidOut,
} from "#lib/message-scroller/geometry";
import { createDomRect } from "#tests/unit/support/dom-rect";

// jsdom does not compute layout, so each element's rect, scroll position, and
// dimensions are stubbed directly. Rects are expressed in viewport (client)
// coordinates and shift with the owning viewport's scrollTop.

type RectInput = {
  top: number;
  height: number;
};

const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length > 0) {
    cleanups.pop()?.();
  }
});

// Override window.getComputedStyle once per test so padding stubs read from
// data attributes set on the element.
function stubComputedStyle() {
  const original = window.getComputedStyle;

  window.getComputedStyle = (element: Element) => {
    const style = original(element);

    if (element instanceof HTMLElement && element.dataset.paddingStart) {
      // Only the padding/gap props are read; return a plain stub instead of
      // spreading the live CSSStyleDeclaration (jsdom rejects prop writes on it).
      return {
        gap: "0px",
        rowGap: "0px",
        paddingBlockStart: `${element.dataset.paddingStart}px`,
        paddingTop: `${element.dataset.paddingStart}px`,
        paddingBlockEnd: `${element.dataset.paddingEnd ?? "0"}px`,
        paddingBottom: `${element.dataset.paddingEnd ?? "0"}px`,
      } as CSSStyleDeclaration;
    }

    return style;
  };

  cleanups.push(() => {
    window.getComputedStyle = original;
  });
}

function setRect(element: HTMLElement, rect: RectInput) {
  element.getBoundingClientRect = () => createDomRect(rect.top, rect.height);
}

function setClientHeight(element: HTMLElement, height: number) {
  Object.defineProperty(element, "clientHeight", {
    configurable: true,
    get: () => height,
  });
}

function setProperties(element: HTMLElement, values: Partial<Record<keyof HTMLElement, unknown>>) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(element, name, { configurable: true, value });
  }
}

// Build a viewport/content/items fixture. The viewport rect is anchored at
// `viewportTop` in client space; item rects are given in viewport-relative
// terms and offset by viewportTop so getElementTop math lines up with scrollTop.
// `scale` draws all of it larger or smaller, as a `zoom` around the list does.
function createFixture(options: {
  scale?: number;
  viewportTop?: number;
  viewportHeight: number;
  scrollTop?: number;
  scrollHeight?: number;
  contentPaddingStart?: number;
  contentPaddingEnd?: number;
  items: Array<{
    messageId?: string;
    isScrollAnchor?: boolean;
    top: number;
    height: number;
  }>;
}) {
  const scale = options.scale ?? 1;
  const viewportTop = options.viewportTop ?? 0;
  const scrollTop = options.scrollTop ?? 0;

  const viewport = document.createElement("div");
  const content = document.createElement("div");
  const spacer = document.createElement("div");

  viewport.appendChild(content);
  content.appendChild(spacer);

  setRect(viewport, { top: viewportTop, height: options.viewportHeight * scale });
  setClientHeight(viewport, options.viewportHeight);
  setProperties(viewport, { offsetHeight: options.viewportHeight });
  viewport.scrollTop = scrollTop;

  if (typeof options.scrollHeight === "number") {
    Object.defineProperty(viewport, "scrollHeight", {
      configurable: true,
      get: () => options.scrollHeight as number,
    });
  }

  if (typeof options.contentPaddingStart === "number") {
    content.dataset.paddingStart = String(options.contentPaddingStart);
    content.dataset.paddingEnd = String(options.contentPaddingEnd ?? 0);
  }

  const items = options.items.map((item) => {
    const element = document.createElement("div");

    if (item.messageId) {
      element.dataset.messageId = item.messageId;
    }

    element.dataset.scrollAnchor = item.isScrollAnchor ? "true" : "false";
    // Item rects are in client coordinates: viewport-relative top shifted by the
    // viewport's own top so getElementTop adds back scrollTop correctly.
    setRect(element, { top: viewportTop + item.top * scale, height: item.height * scale });
    content.insertBefore(element, spacer);

    return element;
  });

  return { viewport, content, spacer, items };
}

function createItems(specs: Array<{ id: string; anchor?: boolean }>): Array<HTMLElement> {
  return specs.map((spec) => {
    const element = document.createElement("div");
    element.dataset.messageId = spec.id;
    element.dataset.scrollAnchor = spec.anchor ? "true" : "false";
    return element;
  });
}

describe("getElementScrollTop", () => {
  it("aligns to start by subtracting content padding and margin", () => {
    stubComputedStyle();
    const { items, spacer, viewport } = createFixture({
      viewportHeight: 200,
      scrollTop: 0,
      contentPaddingStart: 10,
      contentPaddingEnd: 10,
      items: [{ messageId: "a", top: 100, height: 50 }],
    });

    // elementTop = 100; minus padding.start (10) minus scrollMargin (5).
    expect(
      getElementScrollTop({
        align: "start",
        element: items[0]!,
        scrollMargin: 5,
        spacer,
        viewport,
      }),
    ).toBe(85);
  });

  it("centers the element within the padded inset", () => {
    stubComputedStyle();
    const { items, spacer, viewport } = createFixture({
      viewportHeight: 200,
      scrollTop: 0,
      contentPaddingStart: 20,
      contentPaddingEnd: 20,
      items: [{ messageId: "a", top: 300, height: 40 }],
    });

    // insetHeight = 200 - 20 - 20 = 160; offset = (160 - 40) / 2 = 60.
    // elementTop (300) - padding.start (20) - 60 - scrollMargin (0) = 220.
    expect(
      getElementScrollTop({
        align: "center",
        element: items[0]!,
        scrollMargin: 0,
        spacer,
        viewport,
      }),
    ).toBe(220);
  });

  it("aligns to end against the viewport bottom", () => {
    stubComputedStyle();
    const { items, spacer, viewport } = createFixture({
      viewportHeight: 200,
      scrollTop: 0,
      contentPaddingStart: 0,
      contentPaddingEnd: 8,
      items: [{ messageId: "a", top: 300, height: 50 }],
    });

    // elementTop (300) - clientHeight (200) + height (50) + padding.end (8)
    //   + scrollMargin (0) = 158.
    expect(
      getElementScrollTop({
        align: "end",
        element: items[0]!,
        scrollMargin: 0,
        spacer,
        viewport,
      }),
    ).toBe(158);
  });

  it("returns the current scrollTop when nearest and already visible", () => {
    stubComputedStyle();
    const { items, spacer, viewport } = createFixture({
      viewportHeight: 200,
      viewportTop: 0,
      scrollTop: 50,
      contentPaddingStart: 0,
      contentPaddingEnd: 0,
      // Element top relative to viewport is 60, so in content space it sits at
      // scrollTop (50) + 60 = 110, fully inside [50, 250].
      items: [{ messageId: "a", top: 60, height: 40 }],
    });

    expect(
      getElementScrollTop({
        align: "nearest",
        element: items[0]!,
        scrollMargin: 0,
        spacer,
        viewport,
      }),
    ).toBe(50);
  });

  it("scrolls up to reveal an element above the viewport when nearest", () => {
    stubComputedStyle();
    const { items, spacer, viewport } = createFixture({
      viewportHeight: 200,
      viewportTop: 0,
      scrollTop: 300,
      contentPaddingStart: 0,
      contentPaddingEnd: 0,
      // Relative top -100 means content-space top is 300 + (-100) = 200, which
      // is above viewportTop (scrollTop 300), so it must scroll up to 200.
      items: [{ messageId: "a", top: -100, height: 40 }],
    });

    expect(
      getElementScrollTop({
        align: "nearest",
        element: items[0]!,
        scrollMargin: 0,
        spacer,
        viewport,
      }),
    ).toBe(200);
  });
});

describe("getContentBottom", () => {
  it("returns padding sum when there are no items", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 200,
      scrollTop: 0,
      contentPaddingStart: 12,
      contentPaddingEnd: 8,
      items: [],
    });

    expect(getContentBottom({ content, spacer, viewport })).toBe(20);
  });

  it("measures from the lowest item bottom plus end padding", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 200,
      viewportTop: 0,
      scrollTop: 30,
      contentPaddingStart: 0,
      contentPaddingEnd: 16,
      items: [
        { messageId: "a", top: 0, height: 100 },
        { messageId: "b", top: 100, height: 150 },
      ],
    });

    // Lowest item bottom in client space is 250; minus viewportRect.top (0)
    // plus scrollTop (30) plus padding.end (16) = 296.
    expect(getContentBottom({ content, spacer, viewport })).toBe(296);
  });

  it("excludes the spacer from the measurement", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 200,
      scrollTop: 0,
      contentPaddingStart: 0,
      contentPaddingEnd: 0,
      items: [{ messageId: "a", top: 0, height: 80 }],
    });

    // Give the spacer a tall rect; it must not raise contentBottom past 80.
    setRect(spacer, { top: 0, height: 9999 });

    expect(getContentBottom({ content, spacer, viewport })).toBe(80);
  });
});

describe("isLaidOut", () => {
  it.each([
    { expected: true, height: 200, name: "has a size" },
    { expected: false, height: 0, name: "is hidden" },
  ])("is $expected for a view that $name", ({ expected, height }) => {
    expect(isLaidOut(createFixture({ items: [], viewportHeight: height }).viewport)).toBe(expected);
  });

  it("is false before the view is on the page", () => {
    expect(isLaidOut(null)).toBe(false);
  });
});

describe("a list that is drawn larger or smaller", () => {
  it.each([{ scale: 1 }, { scale: 1.25 }, { scale: 0.8 }])(
    "has its rows at the places that scrollTop counts in, at $scale times its size",
    ({ scale }) => {
      const { content, items, spacer, viewport } = createFixture({
        items: [
          { height: 100, isScrollAnchor: true, messageId: "a", top: -100 },
          { height: 60, isScrollAnchor: true, messageId: "b", top: 0 },
          { height: 100, messageId: "c", top: 60 },
        ],
        scale,
        scrollTop: 300,
        viewportHeight: 200,
        viewportTop: 40,
      });
      const [, element = viewport] = items;
      const place = { scrollMargin: 0, spacer, viewport };

      expect(getElementTop(element, viewport)).toBeCloseTo(300);
      expect(getElementScrollTop({ ...place, align: "end", element })).toBeCloseTo(160);
      expect(getContentBottom({ content, spacer, viewport })).toBeCloseTo(460);
      expect(getNearestScrollAlign({ element, spacer, viewport })).toBeNull();
      expect(
        getMessageScrollerVisibilityState({
          ...place,
          content,
          scrollPreviousItemPeek: 0,
          visibleMessageIds: new Set(),
        }),
      ).toEqual({ currentAnchorId: "b", visibleMessageIds: ["b", "c"] });
    },
  );

  it("is not scaled by the fraction that its size in whole pixels leaves out", () => {
    const { items, viewport } = createFixture({
      items: [{ height: 100, messageId: "a", top: 1000 }],
      viewportHeight: 200,
    });

    setRect(viewport, { height: 200.4, top: 0 });

    expect(getElementTop(items[0] ?? viewport, viewport)).toBe(1000);
  });

  // The view is 512.5px high, which the browser gives as 513.
  function createLongList(scale: number) {
    const fixture = createFixture({
      items: [{ height: 60, messageId: "a", top: 39_000 }],
      viewportHeight: 512.5,
      scale,
    });

    setProperties(fixture.viewport, { offsetHeight: 513 });
    setProperties(fixture.content, { offsetHeight: 40_000 });

    return fixture;
  }

  it.each([{ scale: 0.9 }, { scale: 0.9995 }, { scale: 1.1 }])(
    "has the last rows of a long list in their place, at $scale times its size",
    ({ scale }) => {
      const { content, items, viewport } = createLongList(scale);

      setRect(content, { height: 40_000 * scale, top: 0 });

      expect(getElementTop(items[0] ?? viewport, viewport)).toBeCloseTo(39_000);
    },
  );

  it("does not take a zoom of the list alone for one of the view, which scrolls in its own pixels", () => {
    const { content, items, viewport } = createLongList(1);

    setRect(content, { height: 40_000 * 1.25, top: 0 });

    expect(getElementTop(items[0] ?? viewport, viewport)).toBe(39_000);
  });

  it("starts below the border of the view", () => {
    const { items, viewport } = createFixture({
      items: [{ height: 100, messageId: "a", top: 14 }],
      viewportHeight: 200,
    });

    setProperties(viewport, { clientTop: 4 });

    expect(getElementTop(items[0] ?? viewport, viewport)).toBe(10);
  });
});

describe("a row that slides or grows in", () => {
  // Painted 32px below its place in the layout, where it is 400px from the top of the rows.
  function createSlidingRow({ isPositioned }: { isPositioned: boolean }) {
    const fixture = createFixture({
      items: [
        { height: 400, messageId: "a", top: -300 },
        { height: 100, isScrollAnchor: true, messageId: "b", top: 132 },
      ],
      scrollHeight: 532,
      scrollTop: 300,
      viewportHeight: 200,
    });
    const { content, items, viewport } = fixture;
    const [, row = viewport] = items;

    setRect(content, { height: 500, top: -300 });
    setProperties(content, { offsetTop: 8 });
    setProperties(row, {
      getAnimations: () => [{}],
      offsetHeight: 100,
      offsetParent: isPositioned ? content : document.body,
      offsetTop: isPositioned ? 400 : 408,
    });
    setProperties(content, { getAnimations: (options?: GetAnimationsOptions) => (options?.subtree ? [{}] : []) });

    return { ...fixture, row };
  }

  it.each([{ isPositioned: true }, { isPositioned: false }])(
    "is where it ends up, in rows with a position of their own: $isPositioned",
    ({ isPositioned }) => {
      const { content, row, spacer, viewport } = createSlidingRow({ isPositioned });

      expect(getElementTop(row, viewport)).toBe(400);
      expect(getContentBottom({ content, spacer, viewport })).toBe(500);
    },
  );

  it("does not move the end of the list down with it", () => {
    const { content, row, spacer, viewport } = createSlidingRow({ isPositioned: true });

    expect(getEndScrollTop({ content, spacer, viewport })).toBe(300);

    setProperties(row, { getAnimations: () => [] });
    setProperties(content, { getAnimations: () => [] });

    expect(getEndScrollTop({ content, spacer, viewport })).toBe(332);
  });

  it("leaves the end to the browser when the app has put something below the list", () => {
    const { content, spacer, viewport } = createSlidingRow({ isPositioned: true });

    viewport.append(document.createElement("p"));

    expect(getEndScrollTop({ content, spacer, viewport })).toBe(332);
  });
});

describe("getMessageScrollerItems", () => {
  it("lists the rows of a list in another window, such as a frame", () => {
    const frame = document.body.appendChild(document.createElement("iframe"));

    cleanups.push(() => frame.remove());

    const page = frame.contentDocument ?? document;
    const content = page.createElement("div");
    const row = content.appendChild(page.createElement("div"));
    const spacer = content.appendChild(page.createElement("div"));

    expect(row).not.toBeInstanceOf(HTMLElement);
    expect(getMessageScrollerItems(content, spacer)).toEqual([row]);
  });

  it("leaves out what is no row", () => {
    const content = document.createElement("div");

    content.append(document.createElementNS("http://www.w3.org/2000/svg", "svg"));

    expect(getMessageScrollerItems(content, null)).toEqual([]);
  });
});

describe("getLastScrollAnchor", () => {
  it("finds the last anchor scanning from the end", () => {
    const items = createItems([{ id: "a", anchor: true }, { id: "b", anchor: true }, { id: "c" }]);

    expect(getLastScrollAnchor(items)).toBe(items[1]);
  });

  it("returns null when there are no anchors", () => {
    const items = createItems([{ id: "a" }, { id: "b" }]);

    expect(getLastScrollAnchor(items)).toBeNull();
  });
});

describe("getTurnChanges", () => {
  // "+" marks an anchor, "?" a row without a message id.
  const createRows = (names: string) => {
    const rows = new Map<string, HTMLElement>();

    return names.split(" ").map((name) => {
      const row = rows.get(name) ?? createRow(name);

      rows.set(name, row);

      return row;
    });
  };

  const createRow = (name: string): HTMLElement => {
    const row = document.createElement("div");

    row.dataset.scrollAnchor = name.includes("+") ? "true" : "false";
    row.title = name;

    if (!name.includes("?")) {
      row.dataset.messageId = name;
    }

    return row;
  };

  it.each([
    { name: "one below the last message", from: "a b+", to: "a b+ c+", newTurns: "c+" },
    { name: "each of several below it", from: "a", to: "a b+ c d+", newTurns: "b+ d+" },
    { name: "one that takes the place of a row that was no turn", from: "a+ typing", to: "a+ b+", newTurns: "b+" },
    { name: "one above a row without an id that stays last", from: "a typing?", to: "a b+ typing?", newTurns: "b+" },
    { name: "one that comes in with older messages", from: "a b+", to: "older+ a b+ c+", newTurns: "c+" },
    { name: "no older message", from: "a b+", to: "older+ a b+", newTurns: "" },
    { name: "no older message in a list without ids", from: "a? b?", to: "older?+ a? b?", newTurns: "" },
    { name: "no message that was there when a reply comes in", from: "a+ typing", to: "a+ reply", newTurns: "" },
    { name: "no message that gets another id", from: "a b+", to: "a saved+", newTurns: "" },
    { name: "no message that gets another id as its reply comes in", from: "a b+", to: "a saved+ reply", newTurns: "" },
  ])("counts as new: $name", ({ from, newTurns, to }) => {
    const names = [...from.split(" "), ...to.split(" ")];
    const rows = createRows(names.join(" "));
    const previousItems = rows.slice(0, from.split(" ").length);
    const items = rows.slice(previousItems.length);

    expect(
      getTurnChanges({ heldTurn: null, items, previousItems })
        .newTurns.map((row) => row.title)
        .join(" "),
    ).toBe(newTurns);
  });

  it.each([
    { name: "on the turn while it is there", from: "a b+ typing", held: 1, to: "a b+ reply", expected: "b+" },
    {
      name: "on the element that takes its place",
      from: "a b+ typing",
      held: 1,
      to: "a saved+ reply",
      expected: "saved+",
    },
    { name: "on it when older messages come in too", from: "a b+", held: 1, to: "older+ a saved+", expected: "saved+" },
    { name: "on nothing once it is gone", from: "a b+ typing", held: 1, to: "a", expected: undefined },
    { name: "on nothing when another turn took another id", from: "a+ b+", held: 1, to: "saved+", expected: undefined },
  ])("keeps the hold $name", ({ expected, from, held, to }) => {
    const rows = createRows([...from.split(" "), ...to.split(" ")].join(" "));
    const previousItems = rows.slice(0, from.split(" ").length);
    const items = rows.slice(previousItems.length);

    expect(getTurnChanges({ heldTurn: previousItems[held] ?? null, items, previousItems }).heldTurn?.title).toBe(
      expected,
    );
  });
});

describe("hasFirstMessages", () => {
  // "+" marks a question, "?" a row without a message id.
  const createRows = (names: string) => {
    const rows = new Map<string, HTMLElement>();

    return names.split(" ").map((name) => {
      const row = rows.get(name) ?? document.createElement("div");

      row.dataset.scrollAnchor = String(name.endsWith("+"));

      if (!name.endsWith("?")) {
        row.dataset.messageId = name;
      }

      rows.set(name, row);

      return row;
    });
  };

  it.each([
    { expected: true, from: "loading?", name: "the saved ones take the place of “Loading…”", to: "a+ b c+ d" },
    { expected: true, from: "loading?", name: "a saved question and its answer do", to: "a+ b" },
    { expected: true, from: "loading?", name: "one saved message does", to: "a" },
    { expected: true, from: "greeting?", name: "the saved ones come in below a greeting", to: "greeting? a+ b c+ d" },
    { expected: false, from: "loading?", name: "another row without an id comes in", to: "error?" },
    { expected: false, from: "greeting?", name: "the reader asks something", to: "greeting? a+" },
    { expected: false, from: "greeting?", name: "the reader asks and the answer starts", to: "greeting? a+ b" },
    { expected: false, from: "greeting?", name: "one message comes in", to: "greeting? a" },
    { expected: false, from: "greeting?", name: "a question takes the place of the greeting", to: "a+" },
    { expected: false, from: "a+ typing?", name: "there was a message before", to: "a+ b" },
  ])("is $expected when $name", ({ expected, from, to }) => {
    const rows = createRows(`${from} ${to}`);
    const previousItems = rows.slice(0, from.split(" ").length);
    const items = rows.slice(previousItems.length);
    const { newTurns } = getTurnChanges({ heldTurn: null, items, previousItems });

    expect(hasFirstMessages({ items, newTurns, previousItems })).toBe(expected);
  });

  it("is true for a list that was empty", () => {
    expect(hasFirstMessages({ items: createRows("a?"), newTurns: [], previousItems: [] })).toBe(true);
  });
});

describe("getMessageScrollerScrollable", () => {
  it("cannot scroll toward either edge when viewport or content is missing", () => {
    const scrollable = getMessageScrollerScrollable({
      content: null,
      scrollEdgeThreshold: 8,
      spacer: null,
      viewport: null,
    });

    expect(scrollable).toMatchObject({
      start: false,
      end: false,
    });
  });

  it("treats sub-threshold gaps at both edges as not scrollable", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 200,
      viewportTop: 0,
      // scrollTop 5 <= threshold 8, so it cannot scroll toward the start.
      scrollTop: 5,
      contentPaddingStart: 0,
      contentPaddingEnd: 0,
      // contentBottom 204; 204 - 5 - 200 = -1 <= 8, so it cannot scroll toward the end.
      items: [{ messageId: "a", top: 199, height: 0 }],
    });

    const scrollable = getMessageScrollerScrollable({
      content,
      scrollEdgeThreshold: 8,
      spacer,
      viewport,
    });

    expect(scrollable).toMatchObject({
      start: false,
      end: false,
    });
  });

  it("can scroll toward both edges past the threshold", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 200,
      viewportTop: 0,
      // scrollTop 100 > threshold 8, so it can scroll toward the start.
      scrollTop: 100,
      contentPaddingStart: 0,
      contentPaddingEnd: 0,
      // contentBottom 1000; 1000 - 100 - 200 = 700 > 8, so it can scroll toward the end.
      items: [{ messageId: "a", top: 900, height: 100 }],
    });

    const scrollable = getMessageScrollerScrollable({
      content,
      scrollEdgeThreshold: 8,
      spacer,
      viewport,
    });

    expect(scrollable).toMatchObject({
      start: true,
      end: true,
    });
  });
});

describe("getMessageScrollerVisibilityState", () => {
  const scrollMargin = 6;
  const scrollPreviousItemPeek = 64;

  // The turn is read from the place a new one lands on, so the two are asked of the same row.
  it.each([0, 12, 40])(
    "names the turn that landed below the padding of the content, at %ipx",
    (contentPaddingStart) => {
      stubComputedStyle();
      const landing = contentPaddingStart + scrollMargin + scrollPreviousItemPeek;
      const { content, items, spacer, viewport } = createFixture({
        viewportHeight: 300,
        scrollTop: 200,
        contentPaddingStart,
        items: [
          { messageId: "first", isScrollAnchor: true, top: landing - 100, height: 40 },
          { messageId: "first-reply", top: landing - 52, height: 44 },
          { messageId: "second", isScrollAnchor: true, top: landing, height: 40 },
          { messageId: "third", isScrollAnchor: true, top: landing + 1, height: 40 },
        ],
      });

      expect(
        getElementScrollTop({
          align: "start",
          element: items[2]!,
          scrollMargin: scrollMargin + scrollPreviousItemPeek,
          spacer,
          viewport,
        }),
      ).toBe(viewport.scrollTop);
      expect(
        getMessageScrollerVisibilityState({
          content,
          scrollMargin,
          scrollPreviousItemPeek,
          spacer,
          viewport,
          visibleMessageIds: new Set(),
        }),
      ).toEqual({ currentAnchorId: "second", visibleMessageIds: ["second", "third"] });
    },
  );

  it("counts a turn that stopped short of the line by the fraction WebKit drops from a scroll position", () => {
    stubComputedStyle();
    const { content, spacer, viewport } = createFixture({
      viewportHeight: 300,
      items: [
        { messageId: "first", isScrollAnchor: true, top: 0, height: 40 },
        { messageId: "second", isScrollAnchor: true, top: scrollMargin + scrollPreviousItemPeek + 0.75, height: 40 },
      ],
    });

    expect(
      getMessageScrollerVisibilityState({
        content,
        scrollMargin,
        scrollPreviousItemPeek,
        spacer,
        viewport,
        visibleMessageIds: new Set(),
      }).currentAnchorId,
    ).toBe("second");
  });
});
