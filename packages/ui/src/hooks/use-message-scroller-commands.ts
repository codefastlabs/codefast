// Callbacks read from stable refs; omitting them from deps is intentional and keeps identities stable.
/* oxlint-disable react-hooks/exhaustive-deps */
import { useCallback } from "react";

import type { MessageScrollerRefs } from "#hooks/use-message-scroller-refs";
import { evaluateMediaQuery, REDUCED_MOTION_QUERY } from "#lib/media-query";
import {
  getElementScrollTop,
  getElementViewportTop,
  getMaxScrollTop,
  getTailSpacerHeight,
} from "#lib/message-scroller/geometry";
import { AUTOSCROLLING_CLEAR_DELAY, SCROLL_POSITION_EPSILON } from "#lib/message-scroller/types";
import type { MessageScrollerScrollOptions } from "#lib/message-scroller/types";

/**
 * Imperative scroll primitives, split from the controller so the move mechanics
 * live apart from the policy that decides when to run them. Each command resolves
 * a target scrollTop and returns false when the viewport is not mounted yet.
 *
 * @since 0.5.0-canary.3
 */
function useMessageScrollerCommands({
  refs,
  commitScrollState,
  scheduleStateCommit,
  scheduleVisibilitySync,
}: {
  refs: MessageScrollerRefs;
  commitScrollState: () => void;
  scheduleStateCommit: () => void;
  scheduleVisibilitySync: () => void;
}) {
  const {
    streamingTurnRef,
    autoScrollRef,
    autoscrollingRef,
    autoscrollingTimeoutRef,
    contentRef,
    defaultScrollPositionAppliedRef,
    itemCountRef,
    messageElementsRef,
    modeRef,
    pendingScrollToMessageRef,
    prependRestoreRef,
    scrollMarginRef,
    scrollPreviousItemPeekRef,
    spacerGapRef,
    spacerHeightRef,
    spacerRef,
    viewportRef,
  } = refs;

  const setAutoScrolling = useCallback(
    (autoscrolling: boolean) => {
      if (autoscrollingTimeoutRef.current !== null) {
        window.clearTimeout(autoscrollingTimeoutRef.current);
        autoscrollingTimeoutRef.current = null;
      }

      if (autoscrollingRef.current !== autoscrolling) {
        autoscrollingRef.current = autoscrolling;
        commitScrollState();
      }

      if (autoscrolling) {
        autoscrollingTimeoutRef.current = window.setTimeout(() => {
          autoscrollingTimeoutRef.current = null;
          autoscrollingRef.current = false;
          commitScrollState();
        }, AUTOSCROLLING_CLEAR_DELAY);
      }
    },
    [commitScrollState],
  );

  const setTailSpacerHeight = useCallback((height: number) => {
    const spacer = spacerRef.current;

    if (!spacer) {
      return;
    }

    const nextHeight = Math.max(0, Math.ceil(height));

    if (spacerHeightRef.current === nextHeight) {
      return;
    }

    spacerHeightRef.current = nextHeight;
    spacer.hidden = nextHeight === 0;
    spacer.style.height = `${nextHeight}px`;
    spacer.style.marginTop = nextHeight > 0 ? `${-spacerGapRef.current}px` : "";
  }, []);

  const scrollToPosition = useCallback(
    (
      scrollTop: number,
      {
        behavior = "auto",
        autoscrolling = false,
      }: {
        behavior?: ScrollBehavior;
        autoscrolling?: boolean;
      } = {},
    ) => {
      const viewport = viewportRef.current;

      if (!viewport) {
        return;
      }

      const nextScrollTop = Math.max(0, scrollTop);

      if (Math.abs(viewport.scrollTop - nextScrollTop) <= SCROLL_POSITION_EPSILON) {
        viewport.scrollTop = nextScrollTop;
        commitScrollState();
        return;
      }

      if (autoscrolling) {
        setAutoScrolling(true);
      }

      viewport.scrollTo({
        top: nextScrollTop,
        // A scripted scroll is out of reach of the stylesheet's reduced motion rule.
        behavior: behavior === "smooth" && evaluateMediaQuery(REDUCED_MOTION_QUERY)?.matches ? "instant" : behavior,
      });
      scheduleStateCommit();
    },
    [commitScrollState, scheduleStateCommit, setAutoScrolling],
  );

  const scrollToStart = useCallback(
    ({ behavior = "auto" }: MessageScrollerScrollOptions = {}) => {
      if (!viewportRef.current) {
        return false;
      }

      setTailSpacerHeight(0);
      streamingTurnRef.current = null;
      modeRef.current = "free-scrolling";
      scrollToPosition(0, { behavior });
      scheduleVisibilitySync();

      return true;
    },
    [scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  const scrollToEnd = useCallback(
    ({ behavior = "auto" }: MessageScrollerScrollOptions = {}) => {
      const viewport = viewportRef.current;

      if (!viewport) {
        return false;
      }

      setTailSpacerHeight(0);
      streamingTurnRef.current = null;
      modeRef.current = autoScrollRef.current ? "following-bottom" : "free-scrolling";
      scrollToPosition(getMaxScrollTop(viewport), {
        autoscrolling: true,
        behavior,
      });
      scheduleVisibilitySync();

      return true;
    },
    [scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  const scrollToElement = useCallback(
    (
      element: HTMLElement,
      { align = "start", behavior = "auto", scrollMargin = scrollMarginRef.current }: MessageScrollerScrollOptions = {},
      {
        keepPreviousPeek = false,
      }: {
        keepPreviousPeek?: boolean;
      } = {},
    ) => {
      const content = contentRef.current;
      const viewport = viewportRef.current;

      if (!content || !viewport || !content.contains(element)) {
        return false;
      }

      const scrollTop = getElementScrollTop({
        align,
        element,
        scrollMargin: keepPreviousPeek ? scrollMargin + scrollPreviousItemPeekRef.current : scrollMargin,
        spacer: spacerRef.current,
        viewport,
      });

      const nextSpacerHeight = getTailSpacerHeight({
        content,
        scrollTop,
        spacer: spacerRef.current,
        viewport,
      });

      setTailSpacerHeight(nextSpacerHeight);
      // Seed the prepend anchor with the jump target so a prepend that lands
      // before this scroll settles still preserves the jumped-to row; once it
      // settles, syncAfterScroll's capturePrependAnchor re-captures it from the
      // first visible row.
      prependRestoreRef.current = {
        element,
        viewportTop: getElementViewportTop(element, viewport),
      };

      modeRef.current = keepPreviousPeek ? "anchored-to-message" : "settling-jump";
      streamingTurnRef.current = keepPreviousPeek ? element : null;

      scrollToPosition(scrollTop, { behavior });
      scheduleVisibilitySync();

      return true;
    },
    [scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  const reanchorToAnchoredMessage = useCallback(
    ({ followOnSpacerConsumed = false }: { followOnSpacerConsumed?: boolean } = {}) => {
      if (modeRef.current !== "anchored-to-message") {
        return false;
      }

      const element = streamingTurnRef.current;

      if (!element || !element.isConnected) {
        // An unmounted anchor can never re-place; drop the hold so the follow
        // arm is not blocked by a mode nothing else exits.
        streamingTurnRef.current = null;
        modeRef.current = "free-scrolling";

        return false;
      }

      const content = contentRef.current;
      const viewport = viewportRef.current;

      // The reply streaming below the anchor consumes the tail spacer as it
      // grows; once the placement would need none, the reader is at the live
      // edge and the hold hands off to follow-bottom in one scroll command.
      if (
        followOnSpacerConsumed &&
        autoScrollRef.current &&
        spacerHeightRef.current > 0 &&
        content &&
        viewport &&
        content.contains(element)
      ) {
        const scrollTop = getElementScrollTop({
          align: "start",
          element,
          scrollMargin: scrollMarginRef.current + scrollPreviousItemPeekRef.current,
          spacer: spacerRef.current,
          viewport,
        });

        if (getTailSpacerHeight({ content, scrollTop, spacer: spacerRef.current, viewport }) <= 0) {
          return scrollToEnd({ behavior: "auto" });
        }
      }

      // Re-run the placement so the tail spacer is recomputed for the new content
      // height and the turn is held at the reading line.
      return scrollToElement(element, { align: "start" }, { keepPreviousPeek: true });
    },
    [scrollToElement, scrollToEnd],
  );

  // The target row may not be mounted yet (e.g. an async-loaded transcript).
  // When it is missing the request is queued in pendingScrollToMessageRef and
  // flushed later — on registerMessage for that id, or on the next content
  // change. An explicit jump also marks the mount default as applied, so
  // defaultScrollPosition does not override it.
  const scrollToMessage = useCallback(
    (messageId: string, options?: MessageScrollerScrollOptions) => {
      const element = messageElementsRef.current.get(messageId);

      if (!element) {
        if (itemCountRef.current === 0) {
          pendingScrollToMessageRef.current = {
            messageId,
            options,
          };
          defaultScrollPositionAppliedRef.current = true;

          return true;
        }

        return false;
      }

      defaultScrollPositionAppliedRef.current = true;

      if (scrollToElement(element, options)) {
        pendingScrollToMessageRef.current = null;
        return true;
      }

      pendingScrollToMessageRef.current = {
        messageId,
        options,
      };

      return true;
    },
    [scrollToElement],
  );

  const flushPendingScrollToMessage = useCallback(() => {
    const pending = pendingScrollToMessageRef.current;

    if (!pending) {
      return false;
    }

    const element = messageElementsRef.current.get(pending.messageId);

    if (!element) {
      return false;
    }

    const handled = scrollToElement(element, pending.options);

    if (!handled) {
      return false;
    }

    pendingScrollToMessageRef.current = null;
    defaultScrollPositionAppliedRef.current = true;

    return true;
  }, [scrollToElement]);

  return {
    flushPendingScrollToMessage,
    reanchorToAnchoredMessage,
    scrollToElement,
    scrollToEnd,
    scrollToMessage,
    scrollToStart,
  };
}

export { useMessageScrollerCommands };
