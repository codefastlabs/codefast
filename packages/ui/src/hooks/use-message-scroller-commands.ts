// Callbacks read from stable refs; omitting them from deps is intentional and keeps identities stable.
/* oxlint-disable react-hooks/exhaustive-deps */
import { useCallback } from "react";

import type { MessageScrollerRefs } from "#hooks/use-message-scroller-refs";
import { evaluateMediaQuery, REDUCED_MOTION_QUERY } from "#lib/media-query";
import {
  getElementScrollTop,
  getElementTop,
  getElementViewportTop,
  getEndScrollTop,
  getMaxScrollTop,
  getNearestScrollAlign,
  getTailSpacerHeight,
  isLaidOut,
} from "#lib/message-scroller/geometry";
import { LANDING_FRAMES, PLACE_TOLERANCE, SCROLL_POSITION_EPSILON } from "#lib/message-scroller/types";
import type { MessageScrollerScrollOptions, MessageScrollerTarget } from "#lib/message-scroller/types";

/**
 * Imperative scroll primitives, split from the controller so the move mechanics
 * live apart from the policy that decides when to run them. Each command resolves
 * a target scrollTop and returns false when the list is not on the page.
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
    contentRef,
    defaultScrollPositionAppliedRef,
    gestureFramesLeftRef,
    itemsRef,
    landingFrameRef,
    landingRef,
    lastScrollTopRef,
    messageElementsRef,
    modeRef,
    pendingScrollToMessageRef,
    placeRef,
    prependRestoreRef,
    scrollMarginRef,
    scrollPreviousItemPeekRef,
    spacerGapRef,
    spacerHeightRef,
    spacerRef,
    stateStore,
    viewportRef,
  } = refs;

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
    (scrollTop: number, behavior: ScrollBehavior) => {
      const viewport = viewportRef.current;

      if (!viewport) {
        return;
      }

      const nextScrollTop = Math.max(0, scrollTop);

      // Asked to go somewhere, the list has no gesture to wait for.
      gestureFramesLeftRef.current = 0;

      if (Math.abs(viewport.scrollTop - nextScrollTop) <= SCROLL_POSITION_EPSILON) {
        viewport.scrollTop = nextScrollTop;
        lastScrollTopRef.current = viewport.scrollTop;
        commitScrollState();
        return;
      }

      viewport.scrollTo({
        top: nextScrollTop,
        behavior: behavior === "smooth" && !isSmoothScroll(behavior) ? "instant" : behavior,
      });
      lastScrollTopRef.current = viewport.scrollTop;
      scheduleStateCommit();
    },
    [commitScrollState, scheduleStateCommit],
  );

  const scrollToStart = useCallback(
    ({ behavior = "auto" }: MessageScrollerScrollOptions = {}) => {
      if (!isLaidOut(viewportRef.current)) {
        return false;
      }

      landingRef.current = null;
      placeRef.current = null;
      setTailSpacerHeight(0);
      streamingTurnRef.current = null;
      modeRef.current = "free-scrolling";
      scrollToPosition(0, behavior);
      scheduleVisibilitySync();

      return true;
    },
    [scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  const moveToEnd = useCallback(
    (behavior: ScrollBehavior) => {
      const viewport = viewportRef.current;

      if (!isLaidOut(viewport)) {
        return false;
      }

      placeRef.current = null;
      setTailSpacerHeight(0);
      streamingTurnRef.current = null;
      modeRef.current = autoScrollRef.current ? "following-bottom" : "free-scrolling";
      scrollToPosition(getEndScrollTop({ content: contentRef.current, spacer: spacerRef.current, viewport }), behavior);
      scheduleVisibilitySync();

      return true;
    },
    [scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  const getPlacement = useCallback((target: MessageScrollerTarget) => {
    const content = contentRef.current;
    const viewport = viewportRef.current;

    if (target === "end" || !content || !isLaidOut(viewport) || !content.contains(target.element)) {
      return null;
    }

    const { align = "start", element, keepPreviousPeek = false, scrollMargin = scrollMarginRef.current } = target;
    const scrollTop = getElementScrollTop({
      align,
      element,
      scrollMargin: keepPreviousPeek ? scrollMargin + scrollPreviousItemPeekRef.current : scrollMargin,
      spacer: spacerRef.current,
      viewport,
    });

    return {
      element,
      keepPreviousPeek,
      scrollTop,
      spacerHeight: getTailSpacerHeight({ content, scrollTop, spacer: spacerRef.current, viewport }),
      viewport,
    };
  }, []);

  const moveToTarget = useCallback(
    (target: MessageScrollerTarget, behavior: ScrollBehavior) => {
      if (target === "end") {
        return moveToEnd(behavior);
      }

      const placement = getPlacement(target);

      if (!placement) {
        return false;
      }

      const { element, keepPreviousPeek, scrollTop, spacerHeight, viewport } = placement;
      const reachableScrollTop = Math.max(0, scrollTop);
      // Safari scrolls by whole pixels of the screen. Under a `zoom`, a turn that is put back for each fraction of one
      // would go to and fro with every word below it.
      const isHeldThere =
        keepPreviousPeek &&
        streamingTurnRef.current === element &&
        Math.abs(viewport.scrollTop - reachableScrollTop) <= PLACE_TOLERANCE;

      setTailSpacerHeight(spacerHeight);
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

      if (isHeldThere) {
        commitScrollState();
      } else {
        scrollToPosition(reachableScrollTop, behavior);
      }

      placeRef.current = {
        distance: Math.abs(viewport.scrollTop - reachableScrollTop),
        element,
        elementTop: getElementTop(element, viewport),
        scrollTop: reachableScrollTop,
      };
      scheduleVisibilitySync();

      return true;
    },
    [commitScrollState, getPlacement, moveToEnd, scheduleVisibilitySync, scrollToPosition, setTailSpacerHeight],
  );

  // Reports whether the view moves away from where a turn or a jump was placed, with nothing in the layout to explain
  // it. The reader does that by a scrollbar, the Tab key or a search in the page, and none of them says so.
  const isLeavingPlace = useCallback(() => {
    const place = placeRef.current;
    const viewport = viewportRef.current;

    if (!place || !viewport || landingRef.current !== null || !place.element.isConnected) {
      return false;
    }

    const distance = Math.abs(viewport.scrollTop - place.scrollTop);
    const isFarther = distance > place.distance + SCROLL_POSITION_EPSILON;

    place.distance = distance;

    return (
      isFarther &&
      Math.abs(getElementTop(place.element, viewport) - place.elementTop) <= PLACE_TOLERANCE &&
      getMaxScrollTop(viewport) >= place.scrollTop - PLACE_TOLERANCE
    );
  }, []);

  const watchLanding = useCallback(() => {
    const watchFrame = () => {
      landingFrameRef.current = window.requestAnimationFrame(() => {
        landingFrameRef.current = null;

        const landing = landingRef.current;
        const viewport = viewportRef.current;

        if (!landing || !viewport) {
          return;
        }

        const isMoving = landing.isTravelling && viewport.scrollTop !== landing.scrollTop;

        landing.scrollTop = viewport.scrollTop;
        landing.framesLeft = isMoving ? LANDING_FRAMES : landing.framesLeft - 1;

        if (landing.framesLeft === 0) {
          if (!landing.isTravelling) {
            landingRef.current = null;

            return;
          }

          landing.isTravelling = false;
          landing.framesLeft = LANDING_FRAMES;
          moveToTarget(landing.resolveTarget(), "instant");
        }

        watchFrame();
      });
    };

    if (landingRef.current && landingFrameRef.current === null) {
      watchFrame();
    }
  }, [moveToTarget]);

  // A row can still change its height as the view gets there, as one with an image that loads late does, and a position
  // read now would then be off. A jump therefore holds on to its target for a moment.
  const land = useCallback(
    (resolveTarget: () => MessageScrollerTarget, behavior: ScrollBehavior = "auto") => {
      landingRef.current = null;

      if (!moveToTarget(resolveTarget(), behavior)) {
        return false;
      }

      landingRef.current = {
        framesLeft: LANDING_FRAMES,
        isTravelling: isSmoothScroll(behavior),
        resolveTarget,
        scrollTop: viewportRef.current?.scrollTop ?? 0,
      };
      watchLanding();

      return true;
    },
    [moveToTarget, watchLanding],
  );

  // Reports whether a landing answers for the resize; one still travelling lets it pass, to be corrected on arrival.
  const correctLanding = useCallback(() => {
    const landing = landingRef.current;

    if (!landing) {
      return false;
    }

    if (landing.isTravelling) {
      scheduleStateCommit();
      scheduleVisibilitySync();

      return true;
    }

    return moveToTarget(landing.resolveTarget(), "instant");
  }, [moveToTarget, scheduleStateCommit, scheduleVisibilitySync]);

  const scrollToEnd = useCallback(
    ({ behavior = "auto" }: MessageScrollerScrollOptions = {}) => {
      // Follow mode goes back to the end on every resize, so only a scroll that takes time needs a landing there.
      if (autoScrollRef.current && !isSmoothScroll(behavior)) {
        landingRef.current = null;

        return moveToEnd(behavior);
      }

      return land(() => "end", behavior);
    },
    [land, moveToEnd],
  );

  const scrollToElement = useCallback(
    (
      element: HTMLElement,
      { align = "start", behavior = "auto", scrollMargin }: MessageScrollerScrollOptions = {},
      {
        keepPreviousPeek = false,
      }: {
        keepPreviousPeek?: boolean;
      } = {},
    ) => {
      const viewport = viewportRef.current;
      // Settled once: asked again after the move, "nearest" could pick the other edge of a row taller than the view.
      const settledAlign =
        align === "nearest" && isLaidOut(viewport)
          ? getNearestScrollAlign({ element, spacer: spacerRef.current, viewport })
          : align;
      const target = { align: settledAlign ?? align, element, keepPreviousPeek, scrollMargin };

      // An anchored turn is placed again on every resize, and a row in view stays put, so neither needs a landing.
      if (keepPreviousPeek || settledAlign === null) {
        landingRef.current = null;

        return moveToTarget(target, behavior);
      }

      return land(() => target, behavior);
    },
    [land, moveToTarget],
  );

  const reanchorToAnchoredMessage = useCallback(
    ({ followOnSpacerConsumed }: { followOnSpacerConsumed: boolean }) => {
      if (modeRef.current !== "anchored-to-message") {
        return false;
      }

      const element = streamingTurnRef.current;

      if (!element || !element.isConnected) {
        // An unmounted anchor can never re-place; drop the hold so the follow
        // arm is not blocked by a mode nothing else exits, and the room kept
        // for its reply so no blank space stays behind.
        streamingTurnRef.current = null;
        modeRef.current = "free-scrolling";
        setTailSpacerHeight(0);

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
    [scrollToElement, scrollToEnd, setTailSpacerHeight],
  );

  // A gesture lets go of a held turn but leaves the room below it, or the view would move under the reader's hand. What
  // comes in fills that room without moving them, and once it is full a reader who saw the end is followed again.
  const fillTailSpacer = useCallback(
    ({ followOnSpacerConsumed }: { followOnSpacerConsumed: boolean }) => {
      const content = contentRef.current;
      const viewport = viewportRef.current;
      const hasOwnTarget = landingRef.current !== null || modeRef.current === "anchored-to-message";

      if (spacerHeightRef.current === 0 || hasOwnTarget || !content || !viewport) {
        return false;
      }

      const roomLeft = getTailSpacerHeight({
        content,
        scrollTop: viewport.scrollTop,
        spacer: spacerRef.current,
        viewport,
      });
      const wasAtEnd = modeRef.current === "free-scrolling" && !stateStore.getSnapshot().end;

      if (followOnSpacerConsumed && roomLeft <= 0 && autoScrollRef.current && wasAtEnd) {
        return scrollToEnd({ behavior: "auto" });
      }

      setTailSpacerHeight(Math.min(roomLeft, spacerHeightRef.current));

      return false;
    },
    [scrollToEnd, setTailSpacerHeight],
  );

  // The target row may not be mounted yet (e.g. an async-loaded transcript, or
  // one that says "Loading…" until then), or the list may be hidden. The request
  // is then queued in pendingScrollToMessageRef and flushed later — on
  // registerMessage for that id, or on the next content change or resize. An
  // explicit jump also marks the mount default as applied, so
  // defaultScrollPosition does not override it.
  const scrollToMessage = useCallback(
    (messageId: string, options?: MessageScrollerScrollOptions) => {
      const element = messageElementsRef.current.get(messageId);

      if (!element) {
        if (itemsRef.current.length === 0 || messageElementsRef.current.size === 0) {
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
    correctLanding,
    fillTailSpacer,
    flushPendingScrollToMessage,
    isLeavingPlace,
    land,
    moveToEnd,
    reanchorToAnchoredMessage,
    scrollToElement,
    scrollToEnd,
    scrollToMessage,
    scrollToStart,
    watchLanding,
  };
}

// A scripted scroll is out of reach of the stylesheet's reduced motion rule, so the preference is asked for here.
function isSmoothScroll(behavior: ScrollBehavior): boolean {
  return behavior === "smooth" && !evaluateMediaQuery(REDUCED_MOTION_QUERY)?.matches;
}

export { useMessageScrollerCommands };
