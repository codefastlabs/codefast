import type { ComponentProps, MouseEvent, ReactNode, RefObject } from "react";

import type { UseRenderComponentProps } from "#lib/use-render";

/**
 * Default scrollEdgeThreshold. Sub-pixel tolerance so edge detection does not
 * flicker across engines that round scrollTop differently.
 *
 * @since 0.5.0-canary.3
 */
const DEFAULT_SCROLL_EDGE_THRESHOLD = 8;

/**
 * Default scrollPreviousItemPeek. Pixels of the previous item kept visible above
 * a newly anchored row.
 *
 * @since 0.5.0-canary.3
 */
const DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK = 64;

/**
 * Default scrollMargin for scrollToMessage and programmatic targets.
 *
 * @since 0.5.0-canary.3
 */
const DEFAULT_SCROLL_MARGIN = 0;

/**
 * Two fractional scrollTop values within this range are treated as equal, to
 * absorb zoom and HiDPI rounding drift.
 *
 * @since 0.5.0-canary.3
 */
const SCROLL_POSITION_EPSILON = 0.5;

/**
 * How far from its place a row can stop and still count as being there: under a pixel, since engines round a scroll
 * position and WebKit drops its fraction.
 *
 * @since 0.19.0
 */
const PLACE_TOLERANCE = 1;

/**
 * Animation frames a jump keeps its target after it arrives, while a row there can still change its height.
 *
 * @since 0.17.0
 */
const LANDING_FRAMES = 10;

/**
 * Animation frames the list stands still after the last sign of a gesture. A browser takes some of them to start a
 * smooth scroll.
 *
 * @since 0.20.0
 */
const GESTURE_FRAMES = 10;

/**
 * Which end of the list a gesture makes for.
 *
 * @since 0.20.0
 */
type MessageScrollerHeading = "start" | "end";

/**
 * Where each key that scrolls makes for. Space makes for the start with Shift.
 *
 * @since 0.20.0
 */
const SCROLL_KEY_HEADINGS: ReadonlyMap<string, MessageScrollerHeading> = new Map([
  ["ArrowDown", "end"],
  ["ArrowUp", "start"],
  ["End", "end"],
  ["Home", "start"],
  ["PageDown", "end"],
  ["PageUp", "start"],
  [" ", "end"],
]);

/**
 * Internal scroll mode. Derived from intent and commands; decides how the
 * viewport reacts to content and resize.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerMode =
  | "following-bottom" // autoScroll on, pinned to the latest message.
  | "free-scrolling" // reader scrolled away; position left alone (prepends still preserved).
  | "anchored-to-message" // holding a turn at the reading line while it streams.
  | "settling-jump"; // a programmatic jump is animating; intent detection suppressed until it settles.

/**
 * Where a saved transcript opens on the first non-empty render.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerDefaultScrollPosition = "start" | "end" | "last-anchor";

/**
 * Which transcript edge MessageScrollerButton scrolls toward.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerButtonDirection = "start" | "end";

/**
 * Viewport alignment for scrollToMessage and programmatic jumps.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerScrollAlign = "start" | "center" | "end" | "nearest";

/**
 * Options for scrollToMessage, scrollToEnd, and scrollToStart.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerScrollOptions = {
  // Viewport edge or center to align the target to.
  align?: MessageScrollerScrollAlign;
  // Native scroll behavior. "smooth" jumps for people who ask their system for less motion.
  behavior?: ScrollBehavior;
  // Margin on the aligned edge, in pixels. Defaults to the provider scrollMargin.
  scrollMargin?: number;
};

/**
 * What a move aims at: the end of the transcript, or a row and where it goes in the view.
 *
 * @since 0.17.0
 */
type MessageScrollerTarget =
  | "end"
  | {
      element: HTMLElement;
      align?: MessageScrollerScrollAlign | undefined;
      // Leaves the previous row showing above, and holds the row there as a reply streams in below it.
      keepPreviousPeek?: boolean;
      scrollMargin?: number | undefined;
    };

/**
 * Where a turn or a jump was last placed, and how far from there the view was when last seen. A view that moves away
 * while the layout stays the same is the reader's doing.
 *
 * @since 0.19.0
 */
type MessageScrollerPlace = {
  distance: number;
  element: HTMLElement;
  elementTop: number;
  scrollTop: number;
};

/**
 * A jump that has not settled. It keeps the target rather than a position, which is only as right as the heights known
 * when it was read.
 *
 * @since 0.17.0
 */
type MessageScrollerLanding = {
  framesLeft: number;
  // A native smooth scroll is still on its way; correcting it now would cut it short.
  isTravelling: boolean;
  // Asked again on every correction, since the choice itself can hang on a height.
  resolveTarget: () => MessageScrollerTarget;
  scrollTop: number;
};

/**
 * What a reader has opened in the list: how high it was before and when last seen, and where the view stood and how much
 * room there was below the list when they opened it.
 *
 * @since 0.20.0
 */
type MessageScrollerFold = {
  closedHeight: number;
  control: Element;
  height: number;
  room: number;
  scrollTop: number;
};

/**
 * The raw geometry half of the scroll snapshot: which edges the viewport can
 * still scroll toward.
 *
 * @since 0.9.0
 */
type MessageScrollerScrollEdges = {
  // The viewport can scroll toward the start (content is hidden above).
  start: boolean;
  // The viewport can scroll toward the end (content is hidden below).
  end: boolean;
};

/**
 * Scroll snapshot from useMessageScrollerScrollable: the reachable edges plus
 * whether follow-output is engaged.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerScrollable = MessageScrollerScrollEdges & {
  // Follow-output is engaged and already closing any gap toward the end.
  following: boolean;
};

/**
 * Visibility snapshot from useMessageScrollerVisibility.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerVisibilityState = {
  // The anchored turn the reader is in, or null. Stays set after the anchor
  // scrolls above the viewport.
  currentAnchorId: string | null;
  // messageId values intersecting the viewport, in document order.
  visibleMessageIds: Array<string>;
};

/**
 * Headless provider for a chat transcript scroller. Owns scroll behavior and
 * state; renders no DOM.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerProviderProps = {
  children?: ReactNode;
  /**
   * Whether the view follows new messages, and text that grows, while the reader is at the end.
   *
   * @defaultValue false
   */
  autoScroll?: boolean;
  /**
   * Where the list opens: at its `start`, at its `end`, or at `last-anchor`, the last item with `isScrollAnchor`.
   *
   * @defaultValue `"end"`
   */
  defaultScrollPosition?: MessageScrollerDefaultScrollPosition;
  /**
   * How many pixels from an edge still count as being at it.
   *
   * @defaultValue 8
   */
  scrollEdgeThreshold?: number | undefined;
  /**
   * How many pixels of the messages above stay in view when a new anchored item comes in.
   *
   * @defaultValue 64
   */
  scrollPreviousItemPeek?: number | undefined;
  /**
   * How many pixels a jump leaves between the item it goes to and the edge.
   *
   * @defaultValue 0
   */
  scrollMargin?: number | undefined;
};

/**
 * Frame container for a chat transcript scroller. Must render inside a
 * MessageScrollerProvider.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerProps = ComponentProps<"div">;

/**
 * Scrollable viewport. Owns native scroll events and prepend preservation.
 *
 * @since 0.5.0-canary.3
 */
interface MessageScrollerViewportProps extends ComponentProps<"div"> {
  /**
   * Whether the reader's place is kept when older messages load above it.
   *
   * @defaultValue true
   */
  preserveScrollOnPrepend?: boolean;
}

/**
 * Transcript row container. Every direct child should be a MessageScrollerItem.
 *
 * @since 0.5.0-canary.3
 */
interface MessageScrollerContentProps extends ComponentProps<"div"> {
  /**
   * Classes for the space after the last item, which lets a new turn come near the top.
   */
  spacerClassName?: string;
}

/**
 * One transcript row: a message, marker, typing row, separator, or load-more row.
 *
 * @since 0.5.0-canary.3
 */
interface MessageScrollerItemProps extends ComponentProps<"div"> {
  /**
   * The id `scrollToMessage` finds the message by. Give every message one: it also keeps the reader's place when older
   * ones load. Leave it out of a row that is no message, such as "typing".
   */
  messageId?: string;
  /**
   * Marks the start of a turn: a new one comes near the top of the view, wherever the reader was.
   *
   * @defaultValue false
   */
  isScrollAnchor?: boolean;
}

/**
 * State passed to MessageScrollerButton's render prop.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerButtonRenderState = {
  /**
   * Whether there is something to scroll to in that direction.
   */
  active: boolean;
  /**
   * Which end of the list the button scrolls to.
   */
  direction: MessageScrollerButtonDirection;
};

/**
 * Scroll control for the start or end of the transcript.
 *
 * @since 0.5.0-canary.3
 */
interface MessageScrollerButtonProps extends UseRenderComponentProps<"button", MessageScrollerButtonRenderState> {
  /**
   * How the list scrolls there; `smooth` jumps for people who ask their system for less motion.
   *
   * @defaultValue `"smooth"`
   */
  behavior?: ScrollBehavior;
  /**
   * Which end of the list the button scrolls to: its `start` or its `end`.
   *
   * @defaultValue `"end"`
   */
  direction?: MessageScrollerButtonDirection;
}

/**
 * Minimal external store backing useMessageScrollerScrollable, consumed via
 * useSyncExternalStore.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerStore<T> = {
  getSnapshot: () => T;
  setSnapshot: (nextSnapshot: T) => void;
  subscribe: (listener: () => void) => () => void;
};

/**
 * External store backing useMessageScrollerVisibility. Adds reference-counting so
 * tracking stays lazy.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerVisibilityStore = {
  getSnapshot: () => MessageScrollerVisibilityState;
  hasListeners: () => boolean;
  setSnapshot: (nextSnapshot: MessageScrollerVisibilityState) => void;
  subscribe: (listener: () => void, onFirstSubscribe: () => void, onLastUnsubscribe: () => void) => () => void;
};

/**
 * Registers (or, with removedElement, unregisters) a MessageScrollerItem node by
 * messageId.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerRegisterMessage = (
  messageId: string,
  element: HTMLElement | null,
  removedElement?: HTMLElement | null,
) => void;

/**
 * Internal context wiring the parts together. Not part of the public API.
 *
 * @since 0.5.0-canary.3
 */
type MessageScrollerContextValue = {
  focusViewport: () => void;
  handleContentChange: () => void;
  // Reports whether the pass has given the content another height, by the space below its last row.
  handleResize: () => boolean;
  holdForGesture: (heading: MessageScrollerHeading) => void;
  noteFold: (event: MouseEvent<HTMLElement>) => void;
  observeVisibility: () => void;
  // How far below the top of the view the last turn of a list from the server goes, but for the content's own padding.
  openingPeek: number;
  // Where a list from the server opens. CSS alone sees to it, until the script has the list and this goes away.
  openingPosition: Exclude<MessageScrollerDefaultScrollPosition, "start"> | undefined;
  preserveScrollOnPrependRef: RefObject<boolean>;
  releaseLanding: () => void;
  scrollToEnd: (options?: MessageScrollerScrollOptions) => boolean;
  scrollToMessage: (messageId: string, options?: MessageScrollerScrollOptions) => boolean;
  scrollToStart: (options?: MessageScrollerScrollOptions) => boolean;
  setContentElement: (element: HTMLDivElement | null) => void;
  setRootElement: (element: HTMLDivElement | null) => void;
  setSpacerElement: (element: HTMLDivElement | null) => void;
  setViewportElement: (element: HTMLDivElement | null) => void;
  stateStore: MessageScrollerStore<MessageScrollerScrollable>;
  syncAfterScroll: () => void;
  unobserveVisibility: () => void;
  viewportRef: RefObject<HTMLDivElement | null>;
  visibilityStore: MessageScrollerVisibilityStore;
};

/**
 * Initial MessageScrollerScrollable before measurement. Stable reference for the
 * server and first-render snapshot.
 *
 * @since 0.5.0-canary.3
 */
const EMPTY_MESSAGE_SCROLLER_SCROLLABLE: MessageScrollerScrollable = {
  start: false,
  end: false,
  following: false,
};

/**
 * Shared empty array so empty visibility snapshots stay referentially stable.
 *
 * @since 0.5.0-canary.3
 */
const EMPTY_VISIBLE_MESSAGE_IDS: Array<string> = [];

/**
 * Initial MessageScrollerVisibilityState. Nothing tracked, no current anchor.
 *
 * @since 0.5.0-canary.3
 */
const EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE: MessageScrollerVisibilityState = {
  currentAnchorId: null,
  visibleMessageIds: EMPTY_VISIBLE_MESSAGE_IDS,
};

export {
  DEFAULT_SCROLL_EDGE_THRESHOLD,
  DEFAULT_SCROLL_MARGIN,
  DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  EMPTY_MESSAGE_SCROLLER_SCROLLABLE,
  EMPTY_MESSAGE_SCROLLER_VISIBILITY_STATE,
  GESTURE_FRAMES,
  LANDING_FRAMES,
  PLACE_TOLERANCE,
  SCROLL_KEY_HEADINGS,
  SCROLL_POSITION_EPSILON,
};

export type {
  MessageScrollerButtonDirection,
  MessageScrollerButtonProps,
  MessageScrollerButtonRenderState,
  MessageScrollerContentProps,
  MessageScrollerContextValue,
  MessageScrollerDefaultScrollPosition,
  MessageScrollerFold,
  MessageScrollerHeading,
  MessageScrollerItemProps,
  MessageScrollerLanding,
  MessageScrollerMode,
  MessageScrollerPlace,
  MessageScrollerProps,
  MessageScrollerProviderProps,
  MessageScrollerRegisterMessage,
  MessageScrollerScrollAlign,
  MessageScrollerScrollEdges,
  MessageScrollerScrollOptions,
  MessageScrollerScrollable,
  MessageScrollerStore,
  MessageScrollerTarget,
  MessageScrollerViewportProps,
  MessageScrollerVisibilityState,
  MessageScrollerVisibilityStore,
};
