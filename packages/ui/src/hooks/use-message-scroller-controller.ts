// Callbacks read from stable refs; omitting them from deps is intentional and keeps identities stable.
/* oxlint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { MouseEvent, RefObject } from "react";

import { useHasHydrated } from "#hooks/use-has-hydrated";
import { useMessageScrollerCommands } from "#hooks/use-message-scroller-commands";
import { useMessageScrollerRefs } from "#hooks/use-message-scroller-refs";
import { getClosedFoldHeight, getFoldControl, getOpenFoldHeight } from "#lib/message-scroller/fold";
import {
  getContentBottom,
  getElementTop,
  getElementViewportTop,
  getFirstVisibleMessageItem,
  getFlexGap,
  getLastScrollAnchor,
  getListScale,
  getMaxScrollTop,
  getMessageScrollerItems,
  getMessageScrollerScrollable,
  getMessageScrollerVisibilityState,
  getReadingLineOffset,
  getTailSpacerHeight,
  getTurnChanges,
  hasFirstMessages,
  isLaidOut,
} from "#lib/message-scroller/geometry";
import {
  DEFAULT_SCROLL_EDGE_THRESHOLD,
  DEFAULT_SCROLL_MARGIN,
  DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE,
  GESTURE_FRAMES,
  SCROLL_POSITION_EPSILON,
} from "#lib/message-scroller/types";
import type {
  MessageScrollerContextValue,
  MessageScrollerFold,
  MessageScrollerHeading,
  MessageScrollerMode,
  MessageScrollerProviderProps,
  MessageScrollerRegisterMessage,
  MessageScrollerScrollEdges,
  MessageScrollerScrollable,
  MessageScrollerTarget,
} from "#lib/message-scroller/types";

interface ViewSize {
  readonly height: number;
  readonly width: number;
}

// Builds a ref callback that stores the node and runs onMount once it attaches.
function useElementRef(elementRef: RefObject<HTMLDivElement | null>, onMount: () => void) {
  return useCallback(
    (element: HTMLDivElement | null) => {
      elementRef.current = element;

      if (element) {
        onMount();
      }
    },
    [elementRef, onMount],
  );
}

/**
 * Orchestrator hook. Decides when to scroll and delegates the moves to
 * useMessageScrollerCommands; state and visibility commits are coalesced on a
 * requestAnimationFrame and torn down on cleanup for StrictMode safety.
 *
 * @since 0.5.0-canary.3
 */
function useMessageScrollerController({
  autoScroll = false,
  defaultScrollPosition = "end",
  scrollEdgeThreshold = DEFAULT_SCROLL_EDGE_THRESHOLD,
  scrollPreviousItemPeek = DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  scrollMargin = DEFAULT_SCROLL_MARGIN,
}: MessageScrollerProviderProps) {
  const refs = useMessageScrollerRefs({
    autoScroll,
    scrollEdgeThreshold,
    scrollMargin,
    scrollPreviousItemPeek,
  });

  const {
    streamingTurnRef,
    autoScrollRef,
    contentRef,
    defaultScrollPositionAppliedRef,
    gestureFrameRef,
    gestureFramesLeftRef,
    itemsRef,
    landingFrameRef,
    landingRef,
    lastScrollTopRef,
    messageElementsRef,
    modeRef,
    pendingScrollFrameRef,
    pendingScrollToMessageRef,
    prependRestoreRef,
    preserveScrollOnPrependRef,
    rootRef,
    scrollEdgeThresholdRef,
    scrollMarginRef,
    scrollPreviousItemPeekRef,
    spacerGapRef,
    spacerHeightRef,
    spacerRef,
    stateFrameRef,
    stateStore,
    viewportRef,
    visibilityFrameRef,
    visibilityObserverRef,
    visibilityStore,
    visibleMessageIdsRef,
  } = refs;

  const hasHydrated = useHasHydrated();
  const openingPeek = scrollMargin + scrollPreviousItemPeek;
  const openingPosition = hasHydrated || defaultScrollPosition === "start" ? undefined : defaultScrollPosition;
  const foldRef = useRef<MessageScrollerFold | null>(null);
  const hasMissedContentRef = useRef(false);
  const previousDefaultScrollPositionRef = useRef(defaultScrollPosition);
  // The size of the view as the last resize pass left it, with its scrollbar: one that comes or goes is no new size.
  const viewSizeRef = useRef<ViewSize | null>(null);

  const writeStateAttributes = useCallback((state: MessageScrollerScrollable) => {
    const root = rootRef.current;
    const viewport = viewportRef.current;
    const scrollable = [state.start && "start", state.end && "end"].filter(Boolean).join(" ");

    for (const element of [root, viewport]) {
      if (!element) {
        continue;
      }

      if (scrollable) {
        element.setAttribute("data-scrollable", scrollable);
      } else {
        element.removeAttribute("data-scrollable");
      }

      element.toggleAttribute("data-following", state.following);
    }
  }, []);

  // Owns the one follow-bottom transition: arm at the bottom, release on a
  // reader's real scroll up, and drop the mode whenever autoScroll is off so
  // the published follow state can never outlive the prop.
  const reconcileFollowMode = useCallback((scrollable: MessageScrollerScrollEdges) => {
    const scrollTop = getRestingScrollTop(viewportRef.current);
    // Content growing past the live edge also reads as "not at the end", but
    // only a reader moves scrollTop up — releasing on growth would drop follow
    // before the resize pass has caught it up.
    const scrolledUp = scrollTop < lastScrollTopRef.current - SCROLL_POSITION_EPSILON;

    if (!autoScrollRef.current) {
      if (modeRef.current === "following-bottom") {
        modeRef.current = "free-scrolling";
      }

      lastScrollTopRef.current = scrollTop;
      return;
    }

    // The tail spacer makes a freshly anchored turn read as "at the end", and
    // still does once a gesture has let go of it. Arming there would let the
    // first streamed chunk yank the reader away, so the resize pass hands off
    // to following when the reply has filled that room. A smooth scroll up is
    // still "at the end" in its first frames, so a gesture is waited for.
    if (
      !scrollable.end &&
      spacerHeightRef.current === 0 &&
      gestureFramesLeftRef.current === 0 &&
      modeRef.current !== "settling-jump" &&
      modeRef.current !== "anchored-to-message"
    ) {
      modeRef.current = "following-bottom";
      lastScrollTopRef.current = scrollTop;
      return;
    }

    const isTravelling = landingRef.current?.isTravelling === true;

    if (modeRef.current === "following-bottom" && scrollable.end && scrolledUp && !isTravelling) {
      modeRef.current = "free-scrolling";
      lastScrollTopRef.current = scrollTop;
      return;
    }

    // While it follows, the baseline advances only downward, so a sub-epsilon
    // upward drag keeps accumulating toward a release instead of being consumed
    // commit by commit. A smooth scroll on its way leaves it alone.
    if (!isTravelling && (modeRef.current !== "following-bottom" || scrollTop > lastScrollTopRef.current)) {
      lastScrollTopRef.current = scrollTop;
    }
  }, []);

  const commitScrollState = useCallback(() => {
    const viewport = viewportRef.current;

    // A view with a new size gets its resize pass before the next paint, which settles where it stands in it.
    if (!isLaidOut(viewport) || isResized(viewport, viewSizeRef.current)) {
      return;
    }

    const nextEdges = getMessageScrollerScrollable({
      content: contentRef.current,
      scrollEdgeThreshold: scrollEdgeThresholdRef.current,
      spacer: spacerRef.current,
      viewport,
    });

    reconcileFollowMode(nextEdges);

    // The edges publish raw geometry; follow-output rides alongside so a
    // consumer (the end button) can stay quiet while the gap is already being
    // closed, without masking the real end state.
    const nextState: MessageScrollerScrollable = {
      ...nextEdges,
      following: modeRef.current === "following-bottom",
    };

    writeStateAttributes(nextState);
    stateStore.setSnapshot(nextState);
  }, [reconcileFollowMode, stateStore, writeStateAttributes]);

  const scheduleStateCommit = useCallback(() => {
    if (stateFrameRef.current !== null) {
      return;
    }

    stateFrameRef.current = window.requestAnimationFrame(() => {
      stateFrameRef.current = null;
      commitScrollState();
    });
  }, [commitScrollState]);

  const scheduleVisibilitySync = useCallback(() => {
    if (!visibilityStore.hasListeners()) {
      return;
    }

    if (visibilityFrameRef.current !== null) {
      return;
    }

    visibilityFrameRef.current = window.requestAnimationFrame(() => {
      visibilityFrameRef.current = null;

      // A frame can outlive the last unsubscribe. Recomputing here would
      // overwrite the EMPTY snapshot that teardown just wrote, leaving a stale
      // value for the next subscriber to read.
      if (!visibilityStore.hasListeners()) {
        return;
      }

      visibilityStore.setSnapshot(
        getMessageScrollerVisibilityState({
          content: contentRef.current,
          scrollMargin: scrollMarginRef.current,
          scrollPreviousItemPeek: scrollPreviousItemPeekRef.current,
          spacer: spacerRef.current,
          viewport: viewportRef.current,
          visibleMessageIds: visibleMessageIdsRef.current,
        }),
      );
    });
  }, [visibilityStore]);

  const {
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
  } = useMessageScrollerCommands({
    refs,
    commitScrollState,
    scheduleStateCommit,
    scheduleVisibilitySync,
  });

  const restorePrependedAnchor = useCallback(() => {
    const anchor = prependRestoreRef.current;
    const viewport = viewportRef.current;

    if (!anchor || !viewport || !anchor.element.isConnected) {
      return false;
    }

    // Compare the anchor relative to the viewport, not to the content. Native
    // scroll anchoring leaves the viewport-relative position unchanged, so this
    // is a no-op where the browser already handled the prepend and only corrects
    // the scroll where it did not (e.g. Safari) — without trusting a capability
    // flag, which some engines report incorrectly.
    const nextViewportTop = getElementViewportTop(anchor.element, viewport);
    const delta = nextViewportTop - anchor.viewportTop;

    if (Math.abs(delta) <= SCROLL_POSITION_EPSILON) {
      return false;
    }

    viewport.scrollTop += delta;
    lastScrollTopRef.current = viewport.scrollTop;
    anchor.viewportTop = getElementViewportTop(anchor.element, viewport);
    scheduleStateCommit();
    scheduleVisibilitySync();

    return true;
  }, [scheduleStateCommit, scheduleVisibilitySync]);

  const capturePrependAnchor = useCallback(() => {
    const content = contentRef.current;
    const viewport = viewportRef.current;

    if (!content || !viewport) {
      prependRestoreRef.current = null;
      return;
    }

    const anchor = getFirstVisibleMessageItem({
      content,
      spacer: spacerRef.current,
      viewport,
    });

    prependRestoreRef.current = anchor
      ? {
          element: anchor,
          viewportTop: getElementViewportTop(anchor, viewport),
        }
      : null;
  }, []);

  const schedulePendingScrollToMessageFlush = useCallback(() => {
    if (pendingScrollFrameRef.current !== null) {
      return;
    }

    pendingScrollFrameRef.current = window.requestAnimationFrame(() => {
      pendingScrollFrameRef.current = null;

      if (flushPendingScrollToMessage()) {
        capturePrependAnchor();
      }
    });
  }, [capturePrependAnchor, flushPendingScrollToMessage]);

  const resolveLastAnchorTarget = useCallback((): MessageScrollerTarget => {
    const content = contentRef.current;
    const viewport = viewportRef.current;
    const anchor =
      content && viewport ? getLastScrollAnchor(getMessageScrollerItems(content, spacerRef.current)) : null;

    if (!content || !viewport || !anchor) {
      return "end";
    }

    const spacer = spacerRef.current;
    const readingLineOffset = getReadingLineOffset({
      scrollMargin: scrollMarginRef.current,
      scrollPreviousItemPeek: scrollPreviousItemPeekRef.current,
      spacer,
    });
    const turnHeight = getContentBottom({ content, spacer, viewport }) - getElementTop(anchor, viewport);

    // A turn that ends in view leaves the list at its end, without a gap beneath. The CSS that opens a list from the
    // server can tell no more than that, so the turn is measured from its line here too.
    return readingLineOffset + turnHeight <= viewport.clientHeight
      ? "end"
      : { element: anchor, keepPreviousPeek: true };
  }, []);

  // Whether the list waits to see what a gesture moves, and so must not move the view itself.
  const isHeldByGesture = useCallback(
    () => gestureFramesLeftRef.current > 0 && modeRef.current !== "free-scrolling",
    [],
  );

  // The reader has the view: nothing takes it back to where it was, or along with what comes in.
  const letGo = useCallback(() => {
    streamingTurnRef.current = null;
    modeRef.current = "free-scrolling";
  }, []);

  // What a reader opens stays where they opened it. Reports whether that is what the list grows by now, and lets go of
  // what would take the view along: a turn below it, or the end once that is out of view.
  const letGoForFold = useCallback(() => {
    const content = contentRef.current;
    const fold = foldRef.current;
    const viewport = viewportRef.current;

    if (!content || !fold || !viewport) {
      return false;
    }

    if (Math.abs(viewport.scrollTop - fold.scrollTop) > SCROLL_POSITION_EPSILON) {
      foldRef.current = null;

      return false;
    }

    const height = getOpenFoldHeight(fold.control, content);

    if (height === null || height === fold.height) {
      return false;
    }

    foldRef.current = { ...fold, height };

    const turn = streamingTurnRef.current;
    const isAboveTurn = turn !== null && isBefore(fold.control, turn);

    // What has room below the list takes nothing out of view.
    if (!isAboveTurn && height - fold.closedHeight <= fold.room) {
      return false;
    }

    if (!turn || isAboveTurn) {
      letGo();
    }

    return true;
  }, [letGo]);

  // Whether the last row ends out of view. The room kept below it is no part of the list.
  const isEndBelow = useCallback((viewport: HTMLElement) => {
    const content = contentRef.current;

    return (
      content !== null &&
      getContentBottom({ content, spacer: spacerRef.current, viewport }) > viewport.scrollTop + viewport.clientHeight
    );
  }, []);

  const applyDefaultScrollPosition = useCallback(() => {
    if (!defaultScrollPosition || defaultScrollPositionAppliedRef.current || itemsRef.current.length === 0) {
      return false;
    }

    const handled =
      defaultScrollPosition === "last-anchor"
        ? land(resolveLastAnchorTarget)
        : defaultScrollPosition === "end"
          ? scrollToEnd({ behavior: "auto" })
          : scrollToStart({ behavior: "auto" });

    if (!handled) {
      return false;
    }

    defaultScrollPositionAppliedRef.current = true;

    return true;
  }, [defaultScrollPosition, land, resolveLastAnchorTarget, scrollToEnd, scrollToStart]);

  const handleContentChange = useCallback(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    // Rows mount before the view around them, and can come in while the list is hidden. They wait until it is shown.
    hasMissedContentRef.current = !isLaidOut(viewportRef.current);

    if (hasMissedContentRef.current) {
      return;
    }

    const items = getMessageScrollerItems(content, spacerRef.current);
    const previousItems = itemsRef.current;
    const { heldTurn, newTurns } = getTurnChanges({ heldTurn: streamingTurnRef.current, items, previousItems });

    itemsRef.current = items;

    // Reconcile the scroll position with the new content. Every path re-captures
    // the prepend anchor afterward, so each branch just returns.
    //
    // Branch order is load-bearing: first content, a new turn, following, the held turn, the reader's place.
    const reconcileScrollPosition = () => {
      if (flushPendingScrollToMessage()) {
        return;
      }

      if (hasFirstMessages({ items, newTurns, previousItems })) {
        // The app can have gone to a message of its choice already, from the commit that brings them in.
        const hasOwnTarget = modeRef.current === "settling-jump" || pendingScrollToMessageRef.current !== null;

        if (previousItems.length > 0 && !hasOwnTarget) {
          defaultScrollPositionAppliedRef.current = false;
        }

        if (applyDefaultScrollPosition()) {
          return;
        }

        if (
          items.length > 0 &&
          autoScrollRef.current &&
          modeRef.current === "following-bottom" &&
          scrollToEnd({ behavior: "auto" })
        ) {
          return;
        }

        commitScrollState();
        scheduleVisibilitySync();
        return;
      }

      const isFoldOpening = letGoForFold();
      const isFollowing = modeRef.current === "following-bottom" && autoScrollRef.current;
      const [newTurn] = newTurns;

      // Several turns at once leave a reader at the live end there, rather than go back to the first of them.
      if (newTurn && !(isFollowing && newTurns.length > 1)) {
        scrollToElement(newTurn, { align: "start" }, { keepPreviousPeek: true });
        return;
      }

      const isHeld = isHeldByGesture();

      if (isFollowing && !isHeld) {
        scrollToEnd({ behavior: "auto" });
        return;
      }

      streamingTurnRef.current = heldTurn;

      // Not left to the resize pass: a row that goes away below would let the turn slip for a frame.
      if (!isHeld && reanchorToAnchoredMessage({ followOnSpacerConsumed: !isFoldOpening })) {
        return;
      }

      // Older messages come in above the reader's row, but below the first one when that one stays, as a button does.
      const readerIndex = items.findIndex((item) => item === prependRestoreRef.current?.element);
      const didChangeAbove = items.slice(0, readerIndex + 1).some((item, index) => item !== previousItems[index]);

      // A jump that has not settled holds a target of its own.
      if (didChangeAbove && preserveScrollOnPrependRef.current && landingRef.current === null) {
        restorePrependedAnchor();
      }

      if (fillTailSpacer({ followOnSpacerConsumed: !isFoldOpening })) {
        return;
      }

      commitScrollState();
      scheduleVisibilitySync();
    };

    reconcileScrollPosition();
    capturePrependAnchor();
  }, [
    applyDefaultScrollPosition,
    capturePrependAnchor,
    commitScrollState,
    fillTailSpacer,
    flushPendingScrollToMessage,
    isHeldByGesture,
    letGoForFold,
    reanchorToAnchoredMessage,
    restorePrependedAnchor,
    scheduleVisibilitySync,
    scrollToElement,
    scrollToEnd,
  ]);

  const handleResize = useCallback(() => {
    const viewport = viewportRef.current;

    if (!isLaidOut(viewport)) {
      return false;
    }

    const spacerHeight = spacerHeightRef.current;
    const previousSize = viewSizeRef.current;
    // A smaller view consumes tail spacer without any reply growth, so the
    // anchor hold must survive it instead of handing off to the live edge.
    const viewportShrank =
      previousSize !== null &&
      (viewport.offsetHeight < previousSize.height || viewport.offsetWidth < previousSize.width);
    const { end, start } = stateStore.getSnapshot();
    // With both ends in view, the reader is at the one the list opens at.
    const wasAtEnd = !end && (start || defaultScrollPosition !== "start");

    viewSizeRef.current = { height: viewport.offsetHeight, width: viewport.offsetWidth };

    if (hasMissedContentRef.current) {
      handleContentChange();
    } else {
      flushPendingScrollToMessage();
    }

    const reconcileScrollPosition = () => {
      if (correctLanding()) {
        return;
      }

      // The pass at the end of the hold makes up for this one.
      if (isHeldByGesture()) {
        scheduleStateCommit();
        scheduleVisibilitySync();
        return;
      }

      const isFoldOpening = letGoForFold();

      if (modeRef.current === "following-bottom" && autoScrollRef.current) {
        scrollToEnd({ behavior: "auto" });
        return;
      }

      // Hold the anchored turn in place as content below it resizes (a reply
      // streaming in, or a transient marker collapsing) — otherwise the shrinking
      // content lets the browser clamp scrollTop and the turn drops.
      if (reanchorToAnchoredMessage({ followOnSpacerConsumed: !viewportShrank && !isFoldOpening })) {
        return;
      }

      // A reader at the end stays there when the view gets lower, or so narrow that the rows get higher. One who has
      // gone to a message, or is on the way somewhere, does not.
      if (
        viewportShrank &&
        wasAtEnd &&
        modeRef.current === "free-scrolling" &&
        gestureFramesLeftRef.current === 0 &&
        isEndBelow(viewport)
      ) {
        moveToEnd("auto");
        return;
      }

      if (!viewportShrank && fillTailSpacer({ followOnSpacerConsumed: !isFoldOpening })) {
        return;
      }

      scheduleStateCommit();
      scheduleVisibilitySync();
    };

    reconcileScrollPosition();
    // A list that opens at its start sends no scroll event, so its first pass is the first to know the reader's row.
    capturePrependAnchor();

    return spacerHeightRef.current !== spacerHeight;
  }, [
    capturePrependAnchor,
    correctLanding,
    defaultScrollPosition,
    fillTailSpacer,
    flushPendingScrollToMessage,
    handleContentChange,
    isEndBelow,
    isHeldByGesture,
    letGoForFold,
    moveToEnd,
    reanchorToAnchoredMessage,
    scheduleStateCommit,
    scheduleVisibilitySync,
    scrollToEnd,
    stateStore,
  ]);

  const observeVisibility = useCallback(() => {
    const viewport = viewportRef.current;

    if (!viewport || !visibilityStore.hasListeners()) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      scheduleVisibilitySync();
      return;
    }

    if (!visibilityObserverRef.current) {
      const readingLineOffset = getReadingLineOffset({
        scrollMargin: scrollMarginRef.current,
        scrollPreviousItemPeek: scrollPreviousItemPeekRef.current,
        spacer: spacerRef.current,
      });

      visibilityObserverRef.current = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const messageId = (entry.target as HTMLElement).dataset.messageId;

            if (!messageId) {
              continue;
            }

            if (entry.isIntersecting) {
              visibleMessageIdsRef.current.add(messageId);
            } else {
              visibleMessageIdsRef.current.delete(messageId);
            }
          }

          scheduleVisibilitySync();
        },
        {
          root: viewport,
          // The view starts at the reading line, so visibleMessageIds agrees with currentAnchorId. Read once: a change
          // of the padding or of a prop reaches the observer when the next subscriber builds a new one.
          rootMargin: `${-readingLineOffset}px 0px 0px 0px`,
          threshold: [0, 0.01, 0.5, 1],
        },
      );
    }

    messageElementsRef.current.forEach((element) => {
      visibilityObserverRef.current?.observe(element);
    });
    scheduleVisibilitySync();
  }, [scheduleVisibilitySync, visibilityStore]);

  const unobserveVisibility = useCallback(() => {
    if (visibilityFrameRef.current !== null) {
      window.cancelAnimationFrame(visibilityFrameRef.current);
      visibilityFrameRef.current = null;
    }

    visibilityObserverRef.current?.disconnect();
    visibilityObserverRef.current = null;
    visibleMessageIdsRef.current.clear();
    visibilityStore.setSnapshot(EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE);
  }, [visibilityStore]);

  const registerMessage = useCallback<MessageScrollerRegisterMessage>(
    (messageId, element, removedElement) => {
      if (element) {
        messageElementsRef.current.set(messageId, element);
        visibilityObserverRef.current?.observe(element);
        scheduleVisibilitySync();

        if (pendingScrollToMessageRef.current?.messageId === messageId) {
          schedulePendingScrollToMessageFlush();
        }

        return;
      }

      if (removedElement && messageElementsRef.current.get(messageId) === removedElement) {
        messageElementsRef.current.delete(messageId);
        visibleMessageIdsRef.current.delete(messageId);
        visibilityObserverRef.current?.unobserve(removedElement);
        scheduleVisibilitySync();
      }
    },
    [schedulePendingScrollToMessageFlush, scheduleVisibilitySync],
  );

  const releaseLanding = useCallback(() => {
    landingRef.current = null;
  }, []);

  const watchGesture = useCallback(() => {
    const watchFrame = () => {
      gestureFrameRef.current = window.requestAnimationFrame(() => {
        gestureFrameRef.current = null;
        gestureFramesLeftRef.current = Math.max(0, gestureFramesLeftRef.current - 1);

        if (gestureFramesLeftRef.current === 0) {
          handleResize();

          return;
        }

        watchFrame();
      });
    };

    if (gestureFrameRef.current === null) {
      watchFrame();
    }
  }, [handleResize]);

  // A gesture can go to something else, as a key in a field or a wheel over a code block does, or lead nowhere. So the
  // list only stands still for it, and lets go of its place once the view moves.
  const holdForGesture = useCallback(
    (heading: MessageScrollerHeading) => {
      if (landingRef.current?.isTravelling) {
        letGo();
      }

      releaseLanding();

      const canLeadAway = heading === "start" || isHeldInPlace(modeRef.current);

      gestureFramesLeftRef.current = canLeadAway ? GESTURE_FRAMES : 0;

      if (canLeadAway) {
        watchGesture();
      }
    },
    [letGo, releaseLanding, watchGesture],
  );

  // The list stands still for this press too, until what it opens has begun to grow.
  const noteFold = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const content = contentRef.current;
      const viewport = viewportRef.current;
      const control = content && getFoldControl(event.target as Element, content);

      if (!content || !control || !isLaidOut(viewport)) {
        return;
      }

      const height = getClosedFoldHeight(control, content);
      const { scrollTop } = viewport;
      const room = getTailSpacerHeight({ content, scrollTop, spacer: spacerRef.current, viewport });

      foldRef.current = {
        closedHeight: height,
        control,
        height,
        // In the pixels of the screen, as the heights are.
        room: room * getListScale(viewport, content),
        scrollTop,
      };
      releaseLanding();
      gestureFramesLeftRef.current = GESTURE_FRAMES;
      watchGesture();
    },
    [releaseLanding, watchGesture],
  );

  const mirrorStateAttributes = useCallback(
    () => writeStateAttributes(stateStore.getSnapshot()),
    [stateStore, writeStateAttributes],
  );

  const focusViewport = useCallback(() => {
    viewportRef.current?.focus({ preventScroll: true });
  }, []);

  const setRootElement = useElementRef(rootRef, mirrorStateAttributes);
  const setViewportElement = useElementRef(viewportRef, mirrorStateAttributes);

  const setContentElement = useCallback((element: HTMLDivElement | null) => {
    contentRef.current = element;
  }, []);

  const setSpacerElement = useCallback((element: HTMLDivElement | null) => {
    spacerRef.current = element;
    spacerGapRef.current = getFlexGap(element?.parentElement ?? null);
  }, []);

  const syncAfterScroll = useCallback(() => {
    if (!isLaidOut(viewportRef.current)) {
      return;
    }

    const distance = getRestingScrollTop(viewportRef.current) - lastScrollTopRef.current;
    const isLed = gestureFramesLeftRef.current > 0;
    // Rows that grow above move the view down as well, and it is still at the end then.
    const isLedAway =
      isLed && (isHeldInPlace(modeRef.current) ? Math.abs(distance) : -distance) > SCROLL_POSITION_EPSILON;

    if (isLedAway || isLeavingPlace()) {
      letGo();
    }

    if (isLed) {
      gestureFramesLeftRef.current = GESTURE_FRAMES;
    }

    commitScrollState();
    scheduleVisibilitySync();
    capturePrependAnchor();
  }, [capturePrependAnchor, commitScrollState, isLeavingPlace, letGo, scheduleVisibilitySync]);

  const context = useMemo<MessageScrollerContextValue>(
    () => ({
      focusViewport,
      handleContentChange,
      handleResize,
      holdForGesture,
      noteFold,
      observeVisibility,
      openingPeek,
      openingPosition,
      preserveScrollOnPrependRef,
      releaseLanding,
      scrollToEnd,
      scrollToMessage,
      scrollToStart,
      setContentElement,
      setRootElement,
      setSpacerElement,
      setViewportElement,
      stateStore,
      syncAfterScroll,
      unobserveVisibility,
      viewportRef,
      visibilityStore,
    }),
    [
      focusViewport,
      handleContentChange,
      handleResize,
      holdForGesture,
      noteFold,
      observeVisibility,
      openingPeek,
      openingPosition,
      releaseLanding,
      scrollToEnd,
      scrollToMessage,
      scrollToStart,
      setContentElement,
      setRootElement,
      setSpacerElement,
      setViewportElement,
      stateStore,
      syncAfterScroll,
      unobserveVisibility,
      visibilityStore,
    ],
  );

  useLayoutEffect(() => {
    // A new defaultScrollPosition re-arms the initial jump; resetting here rather than during
    // render keeps refs out of render and still lands before the re-apply below.
    if (previousDefaultScrollPositionRef.current !== defaultScrollPosition) {
      previousDefaultScrollPositionRef.current = defaultScrollPosition;
      defaultScrollPositionAppliedRef.current = false;
    }

    if (hasMissedContentRef.current) {
      handleContentChange();
    }

    applyDefaultScrollPosition();
  }, [applyDefaultScrollPosition, defaultScrollPosition, handleContentChange]);

  useEffect(() => {
    // A StrictMode replay cancels the frame below but keeps the landing, so pick its watch up again.
    watchLanding();

    return () => {
      // Reset every ref after cancelling. StrictMode replays effects on the same
      // refs (unmount then remount), so a frame id left non-null here makes the
      // scheduler on remount think a frame is still pending and never reschedule.
      if (stateFrameRef.current !== null) {
        window.cancelAnimationFrame(stateFrameRef.current);
        stateFrameRef.current = null;
      }

      if (visibilityFrameRef.current !== null) {
        window.cancelAnimationFrame(visibilityFrameRef.current);
        visibilityFrameRef.current = null;
      }

      if (pendingScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(pendingScrollFrameRef.current);
        pendingScrollFrameRef.current = null;
      }

      if (landingFrameRef.current !== null) {
        window.cancelAnimationFrame(landingFrameRef.current);
        landingFrameRef.current = null;
      }

      if (gestureFrameRef.current !== null) {
        window.cancelAnimationFrame(gestureFrameRef.current);
        gestureFrameRef.current = null;
        gestureFramesLeftRef.current = 0;
      }

      visibilityObserverRef.current?.disconnect();
      visibilityObserverRef.current = null;
    };
  }, [watchLanding]);

  useLayoutEffect(() => {
    if (autoScroll && modeRef.current === "following-bottom" && itemsRef.current.length > 0) {
      scrollToEnd({ behavior: "auto" });
      return;
    }

    commitScrollState();
  }, [autoScroll, commitScrollState, scrollToEnd]);

  return {
    context,
    registerMessage,
  };
}

// Where the view stands, without the stretch past the end that an elastic scroll shows for a moment.
function getRestingScrollTop(viewport: HTMLElement | null): number {
  return viewport ? Math.min(viewport.scrollTop, getMaxScrollTop(viewport)) : 0;
}

function isBefore(element: Element, other: Element): boolean {
  return (element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

// By more than a pixel: a size in whole pixels can also change by one when the view only moves.
function isResized(viewport: HTMLElement, size: ViewSize | null): boolean {
  return (
    size !== null &&
    (Math.abs(viewport.offsetHeight - size.height) > 1 || Math.abs(viewport.offsetWidth - size.width) > 1)
  );
}

// Whether the list keeps the view at a row, so that a way down leads away from there too.
function isHeldInPlace(mode: MessageScrollerMode): boolean {
  return mode === "anchored-to-message" || mode === "settling-jump";
}

export { useMessageScrollerController };
