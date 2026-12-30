/**
 * What is open over a page, such as the menu: one thing at a time. On a touch screen Back closes it, which an entry of
 * the history over that of the page is there to catch.
 */

import { createValueStore } from "#lib/value-store";

/** The parts of the shell that open over a page. */
type Overlay = "appearance" | "contents" | "language" | "logo" | "menu" | "packages" | "page-actions" | "search";

interface OverlayProps {
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}

/** What the state of an entry has when it is the one that catches Back. The rest of it is that of the page's entry. */
const MARK = "overlay";

const shown = createValueStore<Overlay | undefined>(undefined, followHistory);

/** Whether the current entry is the one that catches Back. */
let isOver = false;

/** The page of the current entry. */
let page = "";

/** What the browser has been asked for and has not done yet: to go one step back, or to load another document. */
let pending: "document" | "step" | undefined;

function stateOfEntry(): Readonly<Record<string, unknown>> {
  return { ...(globalThis.history.state as Readonly<Record<string, unknown>> | null) };
}

/** Reads the entry that has become the current one, which ends what the browser had been asked for. */
function readEntry(): void {
  const { [MARK]: mark, ...state } = stateOfEntry();

  isOver = mark === true;
  page = JSON.stringify([globalThis.location.href, state]);
  pending = undefined;
}

/** Gives what is open its entry, and leaves the entry of what has closed. */
function settleEntry(): void {
  const isOpen = shown.get() !== undefined;

  if (pending !== undefined || isOpen === isOver) {
    return;
  }

  if (!isOpen) {
    pending = "step";
    globalThis.history.back();
  } else if (globalThis.matchMedia("(pointer: coarse)").matches) {
    // Past the router, for which the page stays the same.
    History.prototype.pushState.call(globalThis.history, { ...stateOfEntry(), [MARK]: true }, "");
    readEntry();
  }
}

function onPopState(event: PopStateEvent): void {
  const last = { isOver, page };
  const wasAsked = pending === "step";

  readEntry();

  const isSamePage = isOver !== last.isOver && page === last.page;

  if (isSamePage) {
    // The router would load the page again.
    event.stopImmediatePropagation();
  }

  if (isSamePage && !wasAsked && shown.get() === undefined) {
    // Nothing was open to close, so the visitor meant the page beyond.
    globalThis.history.go(isOver ? 1 : -1);

    return;
  }

  if (!wasAsked) {
    shown.set(undefined);
  }

  settleEntry();
}

/** Opens what a link in an open part leads to, where the router does not: a heading, or another document. */
function onClick(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  const isElsewhere = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || Boolean(link?.target);

  if (isOver && link !== null && !isElsewhere && !event.defaultPrevented) {
    event.preventDefault();
    openAddress(link.href);
  }
}

/** Leaves the page as it is without its open part, whose entry the document that is loading has taken. */
function onPageHide(): void {
  if (pending === "document") {
    isOver = false;
    pending = undefined;
    shown.set(undefined);
  }
}

/** Keeps what is open and the history in step, as long as there is a part that opens. Without one, nothing is open. */
function followHistory(): () => void {
  const following = new AbortController();
  const { signal } = following;
  const pushState = globalThis.history.pushState.bind(globalThis.history);
  const replaceState = globalThis.history.replaceState.bind(globalThis.history);

  // Every page that the router opens comes through here. One that is opened from an open part takes its place.
  globalThis.history.pushState = (...entry) => {
    (isOver ? replaceState : pushState)(...entry);
    readEntry();
    shown.set(undefined);
  };

  // The router listens too, and only what captures the event comes before it.
  globalThis.addEventListener("popstate", onPopState, { capture: true, signal });
  // React's handlers have run by then, and with them those of the router's links.
  globalThis.addEventListener("click", onClick, { signal });
  // Firefox keeps the page, and says nothing of the entry when the visitor comes back to it.
  globalThis.addEventListener("pagehide", onPageHide, { signal });

  // A page that is loaded again has nothing open.
  readEntry();
  settleEntry();

  return () => {
    following.abort();
    globalThis.history.pushState = pushState;
    shown.set(undefined);
  };
}

/**
 * Opens a part of the shell in place of the one that is open.
 *
 * @since 0.0.3
 */
export function openOverlay(overlay: Overlay): void {
  shown.set(overlay);
  settleEntry();
}

/** Closes a part of the shell, if it is the one that is open. */
function closeOverlay(overlay: Overlay): void {
  if (shown.get() === overlay) {
    shown.set(undefined);
    // The press that closes it may open a page too, which then takes its place in the history.
    setTimeout(settleEntry);
  }
}

/**
 * Opens a part of the shell when it is closed, and closes it when it is open.
 *
 * @since 0.0.3
 */
export function toggleOverlay(overlay: Overlay): void {
  if (shown.get() === overlay) {
    closeOverlay(overlay);
  } else {
    openOverlay(overlay);
  }
}

/**
 * Reads whether a part of the shell is open, with the function that opens and closes it: what the root of a dialog, a
 * menu or a popover takes.
 *
 * @since 0.0.3
 */
export function useOverlay(overlay: Overlay): OverlayProps {
  const open = shown.useValue() === overlay;

  return {
    onOpenChange: (opens) => {
      if (opens) {
        openOverlay(overlay);
      } else {
        closeOverlay(overlay);
      }
    },
    open,
  };
}

/**
 * Opens an address that is not for the router: a heading of the page, or another document. Opened from an open part, it
 * takes the place of that part in the history.
 *
 * @since 0.0.3
 */
export function openAddress(address: string): void {
  if (!isOver) {
    globalThis.location.assign(address);

    return;
  }

  const { href: current } = globalThis.location;
  const { hash, href } = new URL(address, current);

  if (href === current) {
    // The entry of the page has this address, and closing goes back to it.
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();

    return;
  }

  if (href.split("#", 1)[0] === current.split("#", 1)[0]) {
    // Safari would leave the state as it is, and with it the mark.
    History.prototype.replaceState.call(globalThis.history, null, "");
    readEntry();
  } else {
    // A step back would keep it from loading. It may also open an app, and then the page stays with its entry.
    pending = "document";
  }

  globalThis.location.replace(href);
}
