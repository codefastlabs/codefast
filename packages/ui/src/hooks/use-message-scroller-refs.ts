import { useRef, useState } from "react";
import type { RefObject } from "react";

import { useLatest } from "#hooks/use-latest";
import {
  areScrollStatesEqual,
  createMessageScrollerStore,
  createMessageScrollerVisibilityStore,
} from "#lib/message-scroller/stores";
import { EMPTY_MESSAGE_SCROLLER_SCROLLABLE } from "#lib/message-scroller/types";
import type {
  MessageScrollerLanding,
  MessageScrollerMode,
  MessageScrollerPlace,
  MessageScrollerScrollable,
  MessageScrollerScrollOptions,
  MessageScrollerStore,
  MessageScrollerVisibilityStore,
} from "#lib/message-scroller/types";

/**
 * Shared mutable ref bag for one MessageScroller, closed over by both the
 * controller and the commands so writes are visible across them without prop
 * threading. stateStore and visibilityStore fan out via useSyncExternalStore.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerRefs = {
  autoScrollRef: RefObject<boolean>;
  autoscrollingRef: RefObject<boolean>;
  autoscrollingTimeoutRef: RefObject<number | null>;
  streamingTurnRef: RefObject<HTMLElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  defaultScrollPositionAppliedRef: RefObject<boolean>;
  gestureFrameRef: RefObject<number | null>;
  gestureFramesLeftRef: RefObject<number>;
  itemsRef: RefObject<ReadonlyArray<HTMLElement>>;
  landingFrameRef: RefObject<number | null>;
  landingRef: RefObject<MessageScrollerLanding | null>;
  lastScrollTopRef: RefObject<number>;
  messageElementsRef: RefObject<Map<string, HTMLElement>>;
  modeRef: RefObject<MessageScrollerMode>;
  pendingScrollFrameRef: RefObject<number | null>;
  placeRef: RefObject<MessageScrollerPlace | null>;
  pendingScrollToMessageRef: RefObject<{
    messageId: string;
    options?: MessageScrollerScrollOptions | undefined;
  } | null>;
  prependRestoreRef: RefObject<{
    element: HTMLElement;
    viewportTop: number;
  } | null>;
  preserveScrollOnPrependRef: RefObject<boolean>;
  rootRef: RefObject<HTMLDivElement | null>;
  scrollEdgeThresholdRef: RefObject<number>;
  scrollMarginRef: RefObject<number>;
  scrollPreviousItemPeekRef: RefObject<number>;
  spacerGapRef: RefObject<number>;
  spacerHeightRef: RefObject<number>;
  spacerRef: RefObject<HTMLDivElement | null>;
  stateFrameRef: RefObject<number | null>;
  stateStore: MessageScrollerStore<MessageScrollerScrollable>;
  viewportRef: RefObject<HTMLDivElement | null>;
  visibilityFrameRef: RefObject<number | null>;
  visibilityObserverRef: RefObject<IntersectionObserver | null>;
  visibilityStore: MessageScrollerVisibilityStore;
  visibleMessageIdsRef: RefObject<Set<string>>;
};

/**
 * Builds the per-instance ref bag: the two external stores constructed once, and
 * the latest prop values mirrored onto refs at commit so callbacks stay stable.
 *
 * @since 0.5.0-canary.3
 */
function useMessageScrollerRefs({
  autoScroll,
  scrollEdgeThreshold,
  scrollMargin,
  scrollPreviousItemPeek,
}: {
  autoScroll: boolean;
  scrollEdgeThreshold: number;
  scrollMargin: number;
  scrollPreviousItemPeek: number;
}): MessageScrollerRefs {
  const autoScrollRef = useLatest(autoScroll);
  const autoscrollingRef = useRef(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const defaultScrollPositionAppliedRef = useRef(false);
  const gestureFrameRef = useRef<number | null>(null);
  // Above zero while the list stands still for a gesture that has not shown yet what it moves.
  const gestureFramesLeftRef = useRef(0);
  const scrollEdgeThresholdRef = useLatest(scrollEdgeThreshold);
  // The rows as the last content change left them, so the next one can tell what came in above and what below.
  const itemsRef = useRef<ReadonlyArray<HTMLElement>>([]);
  const landingFrameRef = useRef<number | null>(null);
  const landingRef = useRef<MessageScrollerLanding | null>(null);
  // Where the list last put the view, or saw it go further down since, so follow-release can tell a reader scrolling up
  // from content growing past the live edge.
  const lastScrollTopRef = useRef(0);
  const modeRef = useRef<MessageScrollerMode>(autoScroll ? "following-bottom" : "free-scrolling");
  const messageElementsRef = useRef(new Map<string, HTMLElement>());
  const pendingScrollToMessageRef = useRef<{
    messageId: string;
    options?: MessageScrollerScrollOptions | undefined;
  } | null>(null);
  const placeRef = useRef<MessageScrollerPlace | null>(null);
  // The row to hold steady on the next prepend: the first visible row, or a jump
  // target seeded by scrollToElement. restorePrependedAnchor reads only this.
  const prependRestoreRef = useRef<{
    element: HTMLElement;
    viewportTop: number;
  } | null>(null);
  // The turn held at the reading line so a reply streaming in below it can re-pin
  // it instead of letting scrollTop clamp it loose.
  const streamingTurnRef = useRef<HTMLElement | null>(null);
  const scrollPreviousItemPeekRef = useLatest(scrollPreviousItemPeek);
  const preserveScrollOnPrependRef = useRef(true);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollMarginRef = useLatest(scrollMargin);
  const pendingScrollFrameRef = useRef<number | null>(null);
  const spacerGapRef = useRef(0);
  const spacerHeightRef = useRef(0);
  const spacerRef = useRef<HTMLDivElement | null>(null);
  const stateFrameRef = useRef<number | null>(null);
  // Stores are created once via lazy state init — never reassigned, so they outlive every render.
  const [stateStore] = useState<MessageScrollerStore<MessageScrollerScrollable>>(() =>
    createMessageScrollerStore(EMPTY_MESSAGE_SCROLLER_SCROLLABLE, areScrollStatesEqual),
  );
  const autoscrollingTimeoutRef = useRef<number | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const visibilityFrameRef = useRef<number | null>(null);
  const visibilityObserverRef = useRef<IntersectionObserver | null>(null);
  const [visibilityStore] = useState<MessageScrollerVisibilityStore>(() => createMessageScrollerVisibilityStore());
  const visibleMessageIdsRef = useRef(new Set<string>());

  return {
    autoScrollRef,
    autoscrollingRef,
    autoscrollingTimeoutRef,
    streamingTurnRef,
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
    placeRef,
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
  };
}

export { useMessageScrollerRefs };
export type { MessageScrollerRefs };
