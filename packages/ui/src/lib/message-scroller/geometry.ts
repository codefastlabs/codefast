import {
  EMPTY_MESSAGE_SCROLLER_SCROLLABLE,
  EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE,
  PLACE_TOLERANCE,
} from "#lib/message-scroller/types";
import type {
  MessageScrollerScrollAlign,
  MessageScrollerScrollEdges,
  MessageScrollerVisibilityState,
} from "#lib/message-scroller/types";

/**
 * Reports whether the view has a size. Without one the list is hidden or not on the page yet, and no row has a place.
 *
 * @since 0.20.0
 */
function isLaidOut<Viewport extends HTMLElement>(viewport: Viewport | null): viewport is Viewport {
  return viewport !== null && viewport.clientHeight > 0;
}

/**
 * Where an element is in the view, from the top edge of the view down.
 */
interface ElementPlace {
  bottom: number;
  height: number;
  top: number;
}

/**
 * Creates the function that reads the place of an element in the pixels `scrollTop` counts in. `getBoundingClientRect`
 * counts in those of the screen, which a `zoom` or a `transform` around the list makes larger or smaller.
 */
function createRuler(viewport: HTMLElement, list: HTMLElement | null): (element: HTMLElement) => ElementPlace {
  const viewportTop = viewport.getBoundingClientRect().top;
  const scale = getListScale(viewport, list);

  const readPainted = (element: HTMLElement): ElementPlace => {
    const rect = element.getBoundingClientRect();
    const height = rect.height / scale;
    const top = (rect.top - viewportTop) / scale - viewport.clientTop;

    return { bottom: top + height, height, top };
  };

  return (element) => {
    const parent = element.parentElement;

    if (!parent || !isAnimated(element)) {
      return readPainted(element);
    }

    // A row that slides or grows in has its place in the layout from the start, and is only painted elsewhere.
    const height = element.offsetHeight;
    const top = readPainted(parent).top - parent.scrollTop + getOffsetInParent(element, parent);

    return { bottom: top + height, height, top };
  };
}

/**
 * @since 0.5.0-canary.3
 */
function getMessageScrollerScrollable({
  content,
  scrollEdgeThreshold,
  spacer,
  viewport,
}: {
  content: HTMLElement | null;
  scrollEdgeThreshold: number;
  spacer: HTMLElement | null;
  viewport: HTMLElement | null;
}): MessageScrollerScrollEdges {
  if (!viewport || !content) {
    return EMPTY_MESSAGE_SCROLLER_SCROLLABLE;
  }

  const contentBottom = getContentBottom({ content, spacer, viewport });

  return {
    start: viewport.scrollTop > scrollEdgeThreshold,
    end: contentBottom - viewport.scrollTop - viewport.clientHeight > scrollEdgeThreshold,
  };
}

/**
 * How far below the top of the view the reading line is: the line a new turn lands on, under the padding of the content
 * and with the end of the previous turn peeking above.
 *
 * @since 0.19.0
 */
function getReadingLineOffset({
  scrollMargin,
  scrollPreviousItemPeek,
  spacer,
}: {
  scrollMargin: number;
  scrollPreviousItemPeek: number;
  spacer: HTMLElement | null;
}): number {
  return getContentBlockPadding(spacer).start + scrollMargin + scrollPreviousItemPeek;
}

/**
 * @since 0.5.0-canary.3
 */
function getMessageScrollerVisibilityState({
  content,
  scrollMargin,
  scrollPreviousItemPeek,
  spacer,
  viewport,
  visibleMessageIds,
}: {
  content: HTMLElement | null;
  scrollMargin: number;
  scrollPreviousItemPeek: number;
  spacer: HTMLElement | null;
  viewport: HTMLElement | null;
  visibleMessageIds: Set<string>;
}): MessageScrollerVisibilityState {
  if (!content || !viewport) {
    return EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE;
  }

  const measure = createRuler(viewport, content);
  // A row that only peeks above the reading line has been read past, so it does not count as visible.
  const lineTop = getReadingLineOffset({ scrollMargin, scrollPreviousItemPeek, spacer });
  const trackByLayout = typeof IntersectionObserver === "undefined";

  const visible: Array<string> = [];
  let currentAnchorId: string | null = null;

  // Walk rows in document order so visible ids come out top-to-bottom.
  for (const item of getMessageScrollerItems(content, spacer)) {
    const messageId = item.dataset.messageId;

    if (!messageId) {
      continue;
    }

    const isAnchor = isScrollAnchor(item);
    // Anchors need a place to compare with the current line; non-anchors lean on the
    // observer set (or a place in the no-observer fallback).
    const place = isAnchor || trackByLayout ? measure(item) : null;

    const isVisible =
      trackByLayout && place
        ? place.bottom > lineTop && place.top < viewport.clientHeight
        : visibleMessageIds.has(messageId);

    if (isVisible) {
      visible.push(messageId);
    }

    // Current is the last anchor to have reached the reading line: the turn you
    // scrolled to (placed at the line) wins over newer turns lower down, the
    // previous turn peeking above the line has been passed, and it stays current
    // even after its header scrolls above the viewport.
    if (isAnchor && place && place.top < lineTop + PLACE_TOLERANCE) {
      currentAnchorId = messageId;
    }
  }

  if (visible.length === 0 && currentAnchorId === null) {
    return EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE;
  }

  return {
    currentAnchorId,
    visibleMessageIds: visible,
  };
}

/**
 * Lists the rows, by what an element can do: in another window, such as that of a frame, its class is another one too.
 *
 * @since 0.5.0-canary.3
 */
function getMessageScrollerItems(content: HTMLElement, spacer: HTMLElement | null) {
  return Array.from(content.children).filter(
    (child): child is HTMLElement => "offsetHeight" in child && child !== spacer,
  );
}

/**
 * Reports whether a content change brings the messages that the list opens with. A row without an id, such as
 * "Loading…", only stands in for them. One message or one turn below a row that stays has just come in, and so has a
 * turn that comes alone.
 *
 * @since 0.20.0
 */
function hasFirstMessages({
  items,
  newTurns,
  previousItems,
}: {
  items: ReadonlyArray<HTMLElement>;
  newTurns: ReadonlyArray<HTMLElement>;
  previousItems: ReadonlyArray<HTMLElement>;
}): boolean {
  if (previousItems.length === 0) {
    return true;
  }

  const messages = items.filter(hasMessageId);

  if (previousItems.some(hasMessageId) || messages.length === 0) {
    return false;
  }

  const isOneMessage = messages.length === 1;
  const isOneTurn = newTurns.length === 1;

  return items.some((item) => previousItems.includes(item)) ? !isOneMessage && !isOneTurn : !isOneMessage || !isOneTurn;
}

/**
 * Sorts the anchors that a content change brought in. One below the last message the list had is a new turn, which older
 * messages never are. One in the place of an anchor that is gone is the same turn in a new element, as when a message
 * gets its real id, and takes over the hold.
 *
 * @since 0.19.0
 */
function getTurnChanges({
  heldTurn,
  items,
  previousItems,
}: {
  heldTurn: HTMLElement | null;
  items: ReadonlyArray<HTMLElement>;
  previousItems: ReadonlyArray<HTMLElement>;
}): { heldTurn: HTMLElement | null; newTurns: Array<HTMLElement> } {
  const previousIndexes = new Map(previousItems.map((item, index) => [item, index]));
  const remaining = new Set(items);
  // A row such as "typing" is no message and may stay last. Without any id, every row counts as a message.
  const hasMessageIds = previousItems.some(hasMessageId);
  const newTurns: Array<HTMLElement> = [];
  let nextHeldTurn = heldTurn && remaining.has(heldTurn) ? heldTurn : null;
  let previousIndex = -1;

  for (const item of items) {
    const keptIndex = previousIndexes.get(item);

    // A new row is counted on from the last kept one, since older messages move every row below them.
    previousIndex = keptIndex ?? previousIndex + 1;

    if (keptIndex !== undefined) {
      if (hasMessageId(item) || !hasMessageIds) {
        newTurns.length = 0;
      }

      continue;
    }

    if (!isScrollAnchor(item)) {
      continue;
    }

    const replaced = previousItems[previousIndex];

    if (!replaced || remaining.has(replaced) || !isScrollAnchor(replaced)) {
      newTurns.push(item);
    } else if (replaced === heldTurn) {
      nextHeldTurn = item;
    }
  }

  return { heldTurn: nextHeldTurn, newTurns };
}

/**
 * @since 0.5.0-canary.3
 */
function getLastScrollAnchor(items: Array<HTMLElement>) {
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index];

    if (item && isScrollAnchor(item)) {
      return item;
    }
  }

  return null;
}

/**
 * @since 0.5.0-canary.3
 */
function getFirstVisibleMessageItem({
  content,
  spacer,
  viewport,
}: {
  content: HTMLElement;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}) {
  const viewportRect = viewport.getBoundingClientRect();

  for (const item of getMessageScrollerItems(content, spacer)) {
    if (!item.dataset.messageId) {
      continue;
    }

    const rect = item.getBoundingClientRect();

    if (rect.bottom > viewportRect.top && rect.top < viewportRect.bottom) {
      return item;
    }
  }

  return null;
}

/**
 * @since 0.5.0-canary.3
 */
function getElementScrollTop({
  align,
  element,
  scrollMargin,
  spacer,
  viewport,
}: {
  align: MessageScrollerScrollAlign;
  element: HTMLElement;
  scrollMargin: number;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}): number {
  const { height: elementHeight, top } = createRuler(viewport, element.parentElement)(element);
  const elementTop = top + viewport.scrollTop;
  const contentPadding = getContentBlockPadding(spacer);

  if (align === "center") {
    const insetHeight = Math.max(0, viewport.clientHeight - contentPadding.start - contentPadding.end);

    return elementTop - contentPadding.start - (insetHeight - elementHeight) / 2 - scrollMargin;
  }

  if (align === "end") {
    return elementTop - viewport.clientHeight + elementHeight + contentPadding.end + scrollMargin;
  }

  if (align === "nearest") {
    const nearestAlign = getNearestScrollAlign({ element, spacer, viewport });

    return nearestAlign
      ? getElementScrollTop({ align: nearestAlign, element, scrollMargin, spacer, viewport })
      : viewport.scrollTop;
  }

  return elementTop - contentPadding.start - scrollMargin;
}

/**
 * Names the edge a `"nearest"` move brings the element to, or `null` when it is in view already.
 *
 * @since 0.17.0
 */
function getNearestScrollAlign({
  element,
  spacer,
  viewport,
}: {
  element: HTMLElement;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}): "start" | "end" | null {
  const { bottom, top } = createRuler(viewport, element.parentElement)(element);
  const contentPadding = getContentBlockPadding(spacer);

  if (top < contentPadding.start) {
    return "start";
  }

  return bottom > viewport.clientHeight - contentPadding.end ? "end" : null;
}

/**
 * @since 0.5.0-canary.3
 */
function getElementTop(element: HTMLElement, viewport: HTMLElement) {
  return getElementViewportTop(element, viewport) + viewport.scrollTop;
}

/**
 * @since 0.5.0-canary.3
 */
function getElementViewportTop(element: HTMLElement, viewport: HTMLElement) {
  return createRuler(viewport, element.parentElement)(element).top;
}

/**
 * @since 0.5.0-canary.3
 */
function getTailSpacerHeight({
  content,
  scrollTop,
  spacer,
  viewport,
}: {
  content: HTMLElement;
  scrollTop: number;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}) {
  const contentBottom = getContentBottom({ content, spacer, viewport });

  return scrollTop + viewport.clientHeight - contentBottom;
}

/**
 * @since 0.5.0-canary.3
 */
function getContentBottom({
  content,
  spacer,
  viewport,
}: {
  content: HTMLElement;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}) {
  const items = getMessageScrollerItems(content, spacer);
  const measure = createRuler(viewport, content);
  const padding = getBlockPadding(content);
  const scrollTop = viewport.scrollTop;
  let contentBottom = padding.start + padding.end;

  for (const item of items) {
    contentBottom = Math.max(contentBottom, measure(item).bottom + scrollTop + padding.end);
  }

  return contentBottom;
}

/**
 * @since 0.5.0-canary.3
 */
function getMaxScrollTop(viewport: HTMLElement) {
  return Math.max(0, viewport.scrollHeight - viewport.clientHeight);
}

/**
 * Reads where the view stands at the end of the list. A message that slides in hangs out below it, which the browser
 * counts as more to scroll to and takes back bit by bit, as if the reader were scrolling up.
 *
 * @since 0.20.0
 */
function getEndScrollTop({
  content,
  spacer,
  viewport,
}: {
  content: HTMLElement | null;
  spacer: HTMLElement | null;
  viewport: HTMLElement;
}): number {
  const maxScrollTop = getMaxScrollTop(viewport);
  // What the app puts below the list is at the end too, and only the browser knows how far that goes.
  const isLast = content?.parentElement === viewport && content.nextElementSibling === null;

  if (!isLast || !isAnimated(content, { subtree: true })) {
    return maxScrollTop;
  }

  const marginBottom = readCssPixel(window.getComputedStyle(content).marginBottom);
  const listBottom = createRuler(viewport, content)(content).bottom + marginBottom + getBlockPadding(viewport).end;
  const bottom = Math.max(listBottom + viewport.scrollTop, getContentBottom({ content, spacer, viewport }));

  return Math.min(maxScrollTop, Math.max(0, Math.ceil(bottom) - viewport.clientHeight));
}

function getBlockPadding(element: HTMLElement) {
  const style = window.getComputedStyle(element);

  return {
    end: readCssPixel(style.paddingBlockEnd || style.paddingBottom),
    start: readCssPixel(style.paddingBlockStart || style.paddingTop),
  };
}

/**
 * @since 0.5.0-canary.3
 */
function getContentBlockPadding(spacer: HTMLElement | null) {
  const content = spacer?.parentElement;

  if (!content) {
    return {
      end: 0,
      start: 0,
    };
  }

  return getBlockPadding(content);
}

/**
 * @since 0.5.0-canary.3
 */
function getFlexGap(element: HTMLElement | null) {
  if (!element) {
    return 0;
  }

  const style = window.getComputedStyle(element);
  const gap = style.rowGap === "normal" ? style.gap : style.rowGap;

  return readCssPixel(gap);
}

function hasMessageId(item: HTMLElement): boolean {
  return Boolean(item.dataset.messageId);
}

function isScrollAnchor(item: HTMLElement) {
  return item.dataset.scrollAnchor === "true";
}

/**
 * Reads how much larger than laid out the view is drawn. Its own height, known in whole pixels, leaves that off by a
 * fraction, which is many pixels at the far end of a list, so the list is asked too, unless it has a `zoom` of its own.
 *
 * @since 0.20.0
 */
function getListScale(viewport: HTMLElement, list: HTMLElement | null): number {
  const viewportScale = getScale(viewport);
  const listScale = list ? getScale(list) : viewportScale;

  return Math.abs(listScale / viewportScale - 1) * viewport.offsetHeight <= 1 ? listScale : viewportScale;
}

// How much larger the element is drawn than it is laid out. What differs by less than a pixel is not scaled.
function getScale(element: HTMLElement): number {
  const { height } = element.getBoundingClientRect();

  return element.offsetHeight > 0 && Math.abs(height - element.offsetHeight) >= 1 ? height / element.offsetHeight : 1;
}

// The DOM that unit tests run in has no animations to ask for.
function isAnimated(element: HTMLElement, options?: GetAnimationsOptions): boolean {
  return "getAnimations" in element && element.getAnimations(options).length > 0;
}

// `offsetTop` counts from the closest ancestor with a position of its own, which the parent need not be.
function getOffsetInParent(element: HTMLElement, parent: HTMLElement): number {
  return element.offsetParent === parent ? parent.clientTop + element.offsetTop : element.offsetTop - parent.offsetTop;
}

function readCssPixel(value: string | undefined) {
  if (!value) {
    return 0;
  }

  const number = Number.parseFloat(value);

  return Number.isFinite(number) ? number : 0;
}

export {
  getContentBottom,
  getElementScrollTop,
  getElementTop,
  getElementViewportTop,
  getEndScrollTop,
  getFirstVisibleMessageItem,
  getFlexGap,
  getLastScrollAnchor,
  getListScale,
  getMaxScrollTop,
  getMessageScrollerItems,
  getMessageScrollerScrollable,
  getMessageScrollerVisibilityState,
  getNearestScrollAlign,
  getReadingLineOffset,
  getTailSpacerHeight,
  getTurnChanges,
  hasFirstMessages,
  isLaidOut,
};
