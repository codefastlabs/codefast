import {
  EMPTY_MESSAGE_SCROLLER_SCROLLABLE,
  EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE,
  READING_LINE_TOLERANCE,
} from "#lib/message-scroller/types";
import type {
  MessageScrollerScrollAlign,
  MessageScrollerScrollEdges,
  MessageScrollerVisibilityState,
} from "#lib/message-scroller/types";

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

  const viewportRect = viewport.getBoundingClientRect();
  // A row that only peeks above the reading line has been read past, so it does not count as visible.
  const lineTop = viewportRect.top + getReadingLineOffset({ scrollMargin, scrollPreviousItemPeek, spacer });
  const trackByLayout = typeof IntersectionObserver === "undefined";

  const visible: Array<string> = [];
  let currentAnchorId: string | null = null;

  // Walk rows in document order so visible ids come out top-to-bottom.
  for (const item of getMessageScrollerItems(content, spacer)) {
    const messageId = item.dataset.messageId;

    if (!messageId) {
      continue;
    }

    const isAnchor = item.dataset.scrollAnchor === "true";
    // Anchors need a rect to place the current line; non-anchors lean on the
    // observer set (or a rect in the no-observer fallback).
    const rect = isAnchor || trackByLayout ? item.getBoundingClientRect() : null;

    const isVisible =
      trackByLayout && rect
        ? rect.bottom > lineTop && rect.top < viewportRect.bottom
        : visibleMessageIds.has(messageId);

    if (isVisible) {
      visible.push(messageId);
    }

    // Current is the last anchor to have reached the reading line: the turn you
    // scrolled to (placed at the line) wins over newer turns lower down, the
    // previous turn peeking above the line has been passed, and it stays current
    // even after its header scrolls above the viewport.
    if (isAnchor && rect && rect.top < lineTop + READING_LINE_TOLERANCE) {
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
 * @since 0.5.0-canary.3
 */
function getMessageScrollerItems(content: HTMLElement, spacer: HTMLElement | null) {
  return Array.from(content.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child !== spacer,
  );
}

/**
 * @since 0.5.0-canary.3
 */
function getNewScrollAnchor(items: Array<HTMLElement>, firstNewIndex: number) {
  for (let index = firstNewIndex; index < items.length; index++) {
    const item = items[index];

    if (item?.dataset.scrollAnchor === "true") {
      return item;
    }
  }

  return null;
}

/**
 * @since 0.5.0-canary.3
 */
function getUnanchoredScrollAnchor(items: Array<HTMLElement>, handledAnchors: { has(element: HTMLElement): boolean }) {
  for (const item of items) {
    if (item.dataset.scrollAnchor === "true" && !handledAnchors.has(item)) {
      return item;
    }
  }

  return null;
}

/**
 * @since 0.5.0-canary.3
 */
function hasMultipleNewScrollAnchors(items: Array<HTMLElement>, firstNewIndex: number) {
  let count = 0;

  for (let index = firstNewIndex; index < items.length; index++) {
    const item = items[index];

    if (item?.dataset.scrollAnchor !== "true") {
      continue;
    }

    count += 1;

    if (count > 1) {
      return true;
    }
  }

  return false;
}

/**
 * @since 0.5.0-canary.3
 */
function getLastScrollAnchor(items: Array<HTMLElement>) {
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index];

    if (item?.dataset.scrollAnchor === "true") {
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
  const elementTop = getElementTop(element, viewport);
  const elementHeight = element.getBoundingClientRect().height;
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
  const elementTop = getElementViewportTop(element, viewport);
  const elementBottom = elementTop + element.getBoundingClientRect().height;
  const contentPadding = getContentBlockPadding(spacer);

  if (elementTop < contentPadding.start) {
    return "start";
  }

  return elementBottom > viewport.clientHeight - contentPadding.end ? "end" : null;
}

/**
 * @since 0.5.0-canary.3
 */
function getElementTop(element: HTMLElement, viewport: HTMLElement) {
  const elementRect = element.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();

  return elementRect.top - viewportRect.top + viewport.scrollTop;
}

/**
 * @since 0.5.0-canary.3
 */
function getElementViewportTop(element: HTMLElement, viewport: HTMLElement) {
  return element.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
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
  const padding = getBlockPadding(content);
  const viewportRect = viewport.getBoundingClientRect();
  const scrollTop = viewport.scrollTop;
  let contentBottom = padding.start + padding.end;

  for (const item of items) {
    const rect = item.getBoundingClientRect();

    contentBottom = Math.max(contentBottom, rect.bottom - viewportRect.top + scrollTop + padding.end);
  }

  return contentBottom;
}

/**
 * @since 0.5.0-canary.3
 */
function getMaxScrollTop(viewport: HTMLElement) {
  return Math.max(0, viewport.scrollHeight - viewport.clientHeight);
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
  getFirstVisibleMessageItem,
  getFlexGap,
  getLastScrollAnchor,
  getMaxScrollTop,
  getMessageScrollerItems,
  getMessageScrollerScrollable,
  getMessageScrollerVisibilityState,
  getNearestScrollAlign,
  getNewScrollAnchor,
  getReadingLineOffset,
  getTailSpacerHeight,
  getUnanchoredScrollAnchor,
  hasMultipleNewScrollAnchors,
};
