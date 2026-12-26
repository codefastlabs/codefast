// Callbacks read from stable refs; omitting them from deps is intentional and keeps identities stable.
/* oxlint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import { useMessageScrollerCommands } from "#hooks/use-message-scroller-commands";
import { useMessageScrollerRefs } from "#hooks/use-message-scroller-refs";
import {
  getContentBottom,
  getElementTop,
  getElementViewportTop,
  getFirstVisibleMessageItem,
  getFlexGap,
  getLastScrollAnchor,
  getMessageScrollerItems,
  getMessageScrollerScrollable,
  getMessageScrollerVisibilityState,
  getNewScrollAnchor,
  getReadingLineOffset,
  getUnanchoredScrollAnchor,
  hasMultipleNewScrollAnchors,
} from "#lib/message-scroller/geometry";
import {
  DEFAULT_SCROLL_EDGE_THRESHOLD,
  DEFAULT_SCROLL_MARGIN,
  DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE,
  SCROLL_POSITION_EPSILON,
} from "#lib/message-scroller/types";
import type {
  MessageScrollerContextValue,
  MessageScrollerProviderProps,
  MessageScrollerRegisterMessage,
  MessageScrollerScrollEdges,
  MessageScrollerScrollable,
  MessageScrollerTarget,
} from "#lib/message-scroller/types";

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
    autoscrollingRef,
    autoscrollingTimeoutRef,
    contentRef,
    defaultScrollPositionAppliedRef,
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
    spacerRef,
    stateFrameRef,
    stateStore,
    viewportRef,
    visibilityFrameRef,
    visibilityObserverRef,
    visibilityStore,
    visibleMessageIdsRef,
    handledScrollAnchorsRef,
  } = refs;

  const previousDefaultScrollPositionRef = useRef(defaultScrollPosition);
  const previousViewportHeightRef = useRef(0);
  const resizeFrameRef = useRef<number | null>(null);

  const writeStateAttributes = useCallback((state: MessageScrollerScrollable) => {
    const root = rootRef.current;
    const viewport = viewportRef.current;
    const scrollable = [state.start && "start", state.end && "end"].filter(Boolean).join(" ");
    const autoScrolling = autoscrollingRef.current;

    for (const element of [root, viewport]) {
      if (!element) {
        continue;
      }

      if (scrollable) {
        element.setAttribute("data-scrollable", scrollable);
      } else {
        element.removeAttribute("data-scrollable");
      }

      element.toggleAttribute("data-autoscrolling", autoScrolling);
      element.toggleAttribute("data-following", state.following);
    }
  }, []);

  // Owns the one follow-bottom transition: arm at the bottom, release on a
  // reader's real scroll up, and drop the mode whenever autoScroll is off so
  // the published follow state can never outlive the prop.
  const reconcileFollowMode = useCallback((scrollable: MessageScrollerScrollEdges) => {
    const scrollTop = viewportRef.current?.scrollTop ?? 0;
    // Content growing past the live edge also reads as "not at the end", but
    // only a reader moves scrollTop up — releasing on growth would drop follow
    // before the frame-coalesced resize handler has caught it up.
    const scrolledUp = scrollTop < lastScrollTopRef.current - SCROLL_POSITION_EPSILON;

    if (!autoScrollRef.current) {
      if (modeRef.current === "following-bottom") {
        modeRef.current = "free-scrolling";
      }

      lastScrollTopRef.current = scrollTop;
      return;
    }

    // The tail spacer makes a freshly anchored turn read as "at the end";
    // arming there would let the first streamed chunk yank the reader off the
    // anchor, so the hold hands off to following in the resize pass instead.
    if (!scrollable.end && modeRef.current !== "settling-jump" && modeRef.current !== "anchored-to-message") {
      modeRef.current = "following-bottom";
      lastScrollTopRef.current = scrollTop;
      return;
    }

    const isScrollingItself = autoscrollingRef.current || landingRef.current?.isTravelling === true;

    if (modeRef.current === "following-bottom" && scrollable.end && scrolledUp && !isScrollingItself) {
      modeRef.current = "free-scrolling";
      lastScrollTopRef.current = scrollTop;
      return;
    }

    // The baseline advances only outside autoscroll suppression and only
    // downward, so a suppressed or sub-epsilon upward drag keeps accumulating
    // toward a release instead of being consumed commit by commit.
    if (!isScrollingItself && scrollTop > lastScrollTopRef.current) {
      lastScrollTopRef.current = scrollTop;
    }
  }, []);

  const commitScrollState = useCallback(() => {
    const nextEdges = getMessageScrollerScrollable({
      content: contentRef.current,
      scrollEdgeThreshold: scrollEdgeThresholdRef.current,
      spacer: spacerRef.current,
      viewport: viewportRef.current,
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
    canResizeSpacer,
    correctLanding,
    flushPendingScrollToMessage,
    land,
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

    const contentBottom = getContentBottom({ content, spacer: spacerRef.current, viewport });

    // A short last turn already fits below the anchor, so opening at the end
    // shows the whole turn without leaving a blank gap beneath it.
    return contentBottom - getElementTop(anchor, viewport) <= viewport.clientHeight
      ? "end"
      : { element: anchor, keepPreviousPeek: true };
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

  const anchorTurn = useCallback(
    (anchor: HTMLElement) => {
      scrollToElement(anchor, { align: "start" }, { keepPreviousPeek: true });
      handledScrollAnchorsRef.current.add(anchor);

      // The turn was placed by an estimate of its height, and may slip when the browser draws it. A content no taller
      // than the view keeps its own height then, so no resize reports it.
      const placeDrawnTurn = (event: Event) => {
        // The browser often reports the row as skipped first, before it draws it.
        if ((event as ContentVisibilityAutoStateChangeEvent).skipped) {
          return;
        }

        anchor.removeEventListener("contentvisibilityautostatechange", placeDrawnTurn);
        reanchorToAnchoredMessage();
      };

      anchor.addEventListener("contentvisibilityautostatechange", placeDrawnTurn);
    },
    [reanchorToAnchoredMessage, scrollToElement],
  );

  const handleContentChange = useCallback(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    const items = getMessageScrollerItems(content, spacerRef.current);
    const previousItems = itemsRef.current;
    const previousItemCount = previousItems.length;

    itemsRef.current = items;

    // Reconcile the scroll position with the new content. Every path re-captures
    // the prepend anchor afterward, so each branch just returns.
    //
    // Branch order is load-bearing: first-content, prepended, appended, updated.
    const reconcileScrollPosition = () => {
      if (flushPendingScrollToMessage()) {
        return;
      }

      if (previousItemCount === 0) {
        if (applyDefaultScrollPosition()) {
          return;
        }

        if (items.length > 0 && autoScrollRef.current && scrollToEnd({ behavior: "auto" })) {
          return;
        }

        commitScrollState();
        scheduleVisibilitySync();
        return;
      }

      const previousFirstItem = previousItems[0];
      const previousFirstItemIndex = previousFirstItem ? items.indexOf(previousFirstItem) : -1;
      const didPrepend = preserveScrollOnPrependRef.current && previousFirstItemIndex > 0;

      if (didPrepend) {
        // Prepended rows are not new appends. Restore the prior scroll position.
        // The restore is a no-op where native scroll anchoring already did it.
        restorePrependedAnchor();
        return;
      }

      if (items.length > previousItemCount) {
        // A new turn is below the last row the list had. A count of the rows would also take older messages for one,
        // which come in higher up, as under a button that stays first.
        const firstNewIndex = items.findLastIndex((item) => previousItems.includes(item)) + 1;
        const anchor = getNewScrollAnchor(items, firstNewIndex);

        if (anchor) {
          // While the reader is following the live end, a batch of several
          // anchored turns arriving at once should keep following the end — not
          // yank back to anchor the first turn of the batch. A single new anchor
          // still moves to the top as usual.
          if (
            autoScrollRef.current &&
            modeRef.current === "following-bottom" &&
            hasMultipleNewScrollAnchors(items, firstNewIndex)
          ) {
            scrollToEnd({ behavior: "auto" });
            return;
          }

          anchorTurn(anchor);
          return;
        }
      }

      if (items.length === previousItemCount) {
        const anchor = getUnanchoredScrollAnchor(items, handledScrollAnchorsRef.current);

        if (anchor) {
          anchorTurn(anchor);
          return;
        }
      }

      // Appends with no new anchor (and content-only updates) fall through here:
      // keep following the end if we still are, otherwise keep the reader's place.
      if (modeRef.current === "following-bottom" && autoScrollRef.current) {
        scrollToEnd({ behavior: "auto" });
        return;
      }

      // Older messages come in above the reader's row, but below the first one when that one stays, as a button does.
      const readerIndex = items.findIndex((item) => item === prependRestoreRef.current?.element);
      const didChangeAbove = items.slice(0, readerIndex + 1).some((item, index) => item !== previousItems[index]);

      // A jump that has not settled holds a target of its own.
      if (didChangeAbove && preserveScrollOnPrependRef.current && landingRef.current === null) {
        restorePrependedAnchor();
      }

      commitScrollState();
      scheduleVisibilitySync();
    };

    reconcileScrollPosition();
    capturePrependAnchor();
  }, [
    anchorTurn,
    applyDefaultScrollPosition,
    capturePrependAnchor,
    commitScrollState,
    flushPendingScrollToMessage,
    restorePrependedAnchor,
    scheduleVisibilitySync,
    scrollToEnd,
  ]);

  const handleResize = useCallback(() => {
    const viewportHeight = viewportRef.current?.clientHeight ?? 0;
    // A shrinking viewport consumes tail spacer without any reply growth, so
    // the anchor hold must survive it instead of handing off to the live edge.
    const viewportShrank = viewportHeight < previousViewportHeightRef.current;

    previousViewportHeightRef.current = viewportHeight;

    const reconcileScrollPosition = () => {
      if (correctLanding()) {
        return;
      }

      if (modeRef.current === "following-bottom" && autoScrollRef.current) {
        scrollToEnd({ behavior: "auto" });
        return;
      }

      // Hold the anchored turn in place as content below it resizes (a reply
      // streaming in, or a transient marker collapsing) — otherwise the shrinking
      // content lets the browser clamp scrollTop and the turn drops.
      if (reanchorToAnchoredMessage({ followOnSpacerConsumed: !viewportShrank })) {
        return;
      }

      scheduleStateCommit();
      scheduleVisibilitySync();
    };

    reconcileScrollPosition();
    // The first pass after the mount is the first to know where the rows are: a list that opens at its start sends no
    // scroll event, and the rows mount before the view around them.
    capturePrependAnchor();
  }, [
    capturePrependAnchor,
    correctLanding,
    reanchorToAnchoredMessage,
    scheduleStateCommit,
    scheduleVisibilitySync,
    scrollToEnd,
  ]);

  // Runs the resize pass synchronously only when no spacer write can occur;
  // otherwise it coalesces onto one shared frame, since resizing the observed
  // spacer during ResizeObserver delivery fires the loop-completed error.
  const scheduleResize = useCallback(() => {
    if (!canResizeSpacer()) {
      if (resizeFrameRef.current !== null) {
        window.cancelAnimationFrame(resizeFrameRef.current);
        resizeFrameRef.current = null;
      }

      handleResize();
      return;
    }

    if (resizeFrameRef.current !== null) {
      return;
    }

    resizeFrameRef.current = window.requestAnimationFrame(() => {
      resizeFrameRef.current = null;
      handleResize();
    });
  }, [canResizeSpacer, handleResize]);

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

  const userScrollIntent = useCallback(() => {
    releaseLanding();

    if (
      modeRef.current === "following-bottom" ||
      modeRef.current === "anchored-to-message" ||
      modeRef.current === "settling-jump"
    ) {
      // A deliberate gesture releases auto-follow, turn-anchoring, and an in-flight
      // programmatic jump so re-pinning (and re-arming) never fights the reader.
      streamingTurnRef.current = null;
      modeRef.current = "free-scrolling";
    }
  }, [releaseLanding]);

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
    commitScrollState();
    scheduleVisibilitySync();
    capturePrependAnchor();
  }, [capturePrependAnchor, commitScrollState, scheduleVisibilitySync]);

  const context = useMemo<MessageScrollerContextValue>(
    () => ({
      focusViewport,
      handleContentChange,
      observeVisibility,
      preserveScrollOnPrependRef,
      releaseLanding,
      scheduleResize,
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
      userScrollIntent,
      viewportRef,
      visibilityStore,
    }),
    [
      focusViewport,
      handleContentChange,
      observeVisibility,
      releaseLanding,
      scheduleResize,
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
      userScrollIntent,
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

    applyDefaultScrollPosition();
  }, [applyDefaultScrollPosition, defaultScrollPosition]);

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

      if (autoscrollingTimeoutRef.current !== null) {
        window.clearTimeout(autoscrollingTimeoutRef.current);
        autoscrollingTimeoutRef.current = null;
      }

      if (pendingScrollFrameRef.current !== null) {
        window.cancelAnimationFrame(pendingScrollFrameRef.current);
        pendingScrollFrameRef.current = null;
      }

      if (resizeFrameRef.current !== null) {
        window.cancelAnimationFrame(resizeFrameRef.current);
        resizeFrameRef.current = null;
      }

      if (landingFrameRef.current !== null) {
        window.cancelAnimationFrame(landingFrameRef.current);
        landingFrameRef.current = null;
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

export { useMessageScrollerController };
