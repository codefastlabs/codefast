import type { AnyRouter, RouterHistory } from "@tanstack/react-router";
import {
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX } from "react";

import { openAddress, openOverlay, toggleOverlay, useOverlay } from "#lib/overlay";
import { stubPointer } from "#tests/unit/support/pointer";

/** Tells of each load of a page by the router. */
const loads = vi.fn<(page: string) => void>();

/** Tells of each address that the browser is asked to open in place of the one that is open. */
const replace = vi.fn<(address: string) => void>();

let router: AnyRouter;
let routerHistory: RouterHistory | undefined;

/** A menu with a link of each kind, and a search. */
function Parts(): JSX.Element {
  const { onOpenChange, open } = useOverlay("menu");
  const search = useOverlay("search");
  const close = (): void => {
    onOpenChange(false);
  };

  return (
    <>
      {open ? (
        <nav>
          <Link to="/second" onClick={close}>
            Second
          </Link>
          <Link to="/first" onClick={close}>
            First
          </Link>
          <a href="#đề-mục" onClick={close}>
            Heading
          </a>
          <a href="https://example.com/#heading" onClick={close}>
            Another site
          </a>
          <a href="#đề-mục" rel="noreferrer" target="_blank">
            Another tab
          </a>
        </nav>
      ) : null}
      {search.open ? <input type="search" /> : null}
      <button type="button" onClick={close}>
        Close the menu
      </button>
      <h2 id="đề-mục">A heading</h2>
      <Outlet />
    </>
  );
}

/** What the visitor sees: the page with its address, and after it what is open over the page. */
function seen(): string {
  const { hash, pathname } = globalThis.location;
  const page = screen.queryByRole("heading", { level: 1 })?.textContent ?? "nothing";
  const open = ["navigation", "searchbox"].filter((role) => screen.queryByRole(role) !== null);

  return [page === pathname ? pathname + decodeURIComponent(hash) : `${page} at ${pathname}`, ...open].join(" ");
}

const turn = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve);
  });

/** Does something as the visitor does, and waits until the browser and the router are done with it. */
async function visitor(action: () => Promise<void> | void): Promise<string> {
  await act(async () => {
    await action();

    // Each step of the history takes a turn or two of the browser's, and may ask for another.
    for (let turns = 0; turns < 12; turns += 1) {
      await turn();
    }
  });

  return seen();
}

/** Goes some entries on in the history, as the browser's own buttons do. */
const step = (by: number): Promise<string> =>
  visitor(() => {
    globalThis.history.go(by);
  });

const back = (): Promise<string> => step(-1);

const press = (role: "button" | "link", name: string): Promise<string> =>
  visitor(() => {
    fireEvent.click(screen.getByRole(role, { name }));
  });

const open = (part: "menu" | "search" = "menu"): Promise<string> =>
  visitor(() => {
    openOverlay(part);
  });

const goTo = (page: string): Promise<string> => visitor(() => void router.navigate({ to: page }));

/** Follows a link of the page itself to a heading. */
const goToHeading = (id: string): Promise<string> =>
  visitor(() => {
    globalThis.location.hash = id;
  });

/** Presses the key of the search some times in a row, in a browser that is slow to step back. */
function pressKeySlowly(times: number): Promise<string> {
  vi.spyOn(globalThis.history, "back").mockImplementation(() => {
    void turn()
      .then(turn)
      .then(turn)
      .then(() => {
        globalThis.history.go(-1);
      });
  });

  return visitor(async () => {
    for (let pressed = 0; pressed < times; pressed += 1) {
      toggleOverlay("search");
      await turn();
    }
  });
}

/** Presses a link, and tells whether that was left to the browser. */
async function isLeftToBrowser(name: string, keys?: MouseEventInit): Promise<boolean> {
  let left = false;

  await visitor(() => {
    left = fireEvent.click(screen.getByRole("link", { name }), keys);
  });

  return left;
}

function leave(): void {
  cleanup();
  routerHistory?.destroy();
}

/** Loads the site at the address that is open. */
function load(): void {
  routerHistory = createBrowserHistory();

  const root = createRootRoute({ component: Parts });
  const pages = ["/before", "/first", "/second"].map((path) =>
    createRoute({
      component: () => <h1>{path}</h1>,
      getParentRoute: () => root,
      loader: () => {
        loads(path);
      },
      path,
    }),
  );

  router = createRouter({ history: routerHistory, routeTree: root.addChildren(pages) });
  render(<RouterProvider router={router} />);
}

/**
 * Stands in for the browser where jsdom falls short: it notes the documents to load, which jsdom cannot. Like Safari, it
 * leaves an entry its state when another heading of the page takes its place.
 */
function stubLocation(): void {
  const { history, location } = globalThis;

  replace.mockReset().mockImplementation((address) => {
    if (address.startsWith(location.origin)) {
      const { state } = history;

      location.replace(address);
      History.prototype.replaceState.call(history, state, "");
    }
  });
  vi.stubGlobal("location", {
    assign: (address: string) => {
      location.assign(address);
    },
    get hash() {
      return location.hash;
    },
    set hash(hash) {
      location.hash = hash;
    },
    get href() {
      return location.href;
    },
    get pathname() {
      return location.pathname;
    },
    replace,
    search: "",
  });
}

/** Loads the site at `/before`, then opens `/first`. */
async function visit(pointer: "finger" | "mouse"): Promise<void> {
  stubPointer(pointer);
  vi.stubGlobal("scrollTo", () => undefined);
  stubLocation();
  globalThis.history.pushState(null, "", "/before");
  load();
  await goTo("/first");
  loads.mockClear();
}

afterEach(() => {
  leave();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("what is open over a page, on a touch screen", () => {
  /** The state of the page's own entry. */
  let ofPage: unknown;

  beforeEach(async () => {
    await visit("finger");
    ({ state: ofPage } = globalThis.history);
  });

  it("closes with Back, which leaves the page as it is, and the next Back opens the page before", async () => {
    expect(await open()).toBe("/first navigation");
    expect(await back()).toBe("/first");
    expect(loads).not.toHaveBeenCalled();
    expect(await back()).toBe("/before");
  });

  it("leaves no step when it closes in another way", async () => {
    await open();
    expect(await press("button", "Close the menu")).toBe("/first");
    expect(globalThis.history.state).toEqual(ofPage);
    expect(loads).not.toHaveBeenCalled();
    expect(await back()).toBe("/before");
  });

  it("gives its place to the page that it opens", async () => {
    await open();

    const { length } = globalThis.history;

    expect(await press("link", "Second")).toBe("/second");
    expect(replace).not.toHaveBeenCalled();
    expect(globalThis.history).toHaveLength(length);
    expect(await back()).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("gives its place to the heading that it opens", async () => {
    await open();

    const { length } = globalThis.history;

    expect(await press("link", "Heading")).toBe("/first#đề-mục");
    expect(globalThis.history).toHaveLength(length);
    expect(await back()).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("leaves no step when its link leads to the page or the heading that is open", async () => {
    await open();
    expect(await press("link", "First")).toBe("/first");

    await open();
    await press("link", "Heading");
    await open();

    const scroll = vi.fn<() => void>();

    screen.getByRole("heading", { level: 2 }).scrollIntoView = scroll;
    expect(await press("link", "Heading")).toBe("/first#đề-mục");
    expect(scroll).toHaveBeenCalledOnce();

    expect(await back()).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("gives its place to another document, and asks for no step back, which would keep it from loading", async () => {
    const stepBack = vi.spyOn(globalThis.history, "back");

    await open();
    expect(await isLeftToBrowser("Another site")).toBe(false);
    expect(replace).toHaveBeenCalledExactlyOnceWith("https://example.com/#heading");
    expect(stepBack).not.toHaveBeenCalled();
  });

  it("is not passed over with the page when Back leads there from the other document", async () => {
    await open();
    await press("link", "Another site");
    globalThis.dispatchEvent(new Event("pagehide"));

    expect(await back()).toBe("/first");
  });

  it("has an entry again on a page that the browser kept in memory and says nothing of", async () => {
    await open();
    await press("link", "Another site");
    globalThis.dispatchEvent(new Event("pagehide"));

    const { length } = globalThis.history;

    await open();
    expect(globalThis.history).toHaveLength(length + 1);
  });

  it("is closed on a page that comes back from memory, when its own link led away from there", async () => {
    await open();
    expect(
      await visitor(() => {
        openAddress("https://example.com/");
      }),
    ).toBe("/first navigation");

    expect(
      await visitor(() => {
        globalThis.dispatchEvent(new Event("pagehide"));
      }),
    ).toBe("/first");
  });

  it("closes with Back on a page that was left with it open and comes back from memory", async () => {
    await open();
    globalThis.dispatchEvent(new Event("pagehide"));

    expect(await back()).toBe("/first");
    expect(loads).not.toHaveBeenCalled();
  });

  it("leaves no step when its link opens an app, and the page stays", async () => {
    await open();
    expect(await press("link", "Another site")).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("closes with Back on the page that is opened after an app", async () => {
    await open();
    await press("link", "Another site");
    await open();
    expect(await press("link", "Second")).toBe("/second");

    expect(await open()).toBe("/second navigation");
    expect(await back()).toBe("/second");
    expect(await back()).toBe("/first");
  });

  it.each([
    ["with Alt", "Heading", { altKey: true }],
    ["with Control", "Heading", { ctrlKey: true }],
    ["with Command", "Heading", { metaKey: true }],
    ["with Shift", "Heading", { shiftKey: true }],
    ["for another tab", "Another tab", {}],
  ])("leaves a link that is pressed %s to the browser", async (_how, link, keys) => {
    await open();
    expect(await isLeftToBrowser(link, keys)).toBe(true);
  });

  it("gives its place to the next part that opens, which stays when the first one closes", async () => {
    await open("menu");

    expect(
      await visitor(() => {
        toggleOverlay("search");
      }),
    ).toBe("/first searchbox");
    expect(await press("button", "Close the menu")).toBe("/first searchbox");
    expect(await back()).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("closes when the page changes in another way", async () => {
    await open();
    expect(await goTo("/second")).toBe("/second");
    expect(await back()).toBe("/first");
  });

  it("is open when its key is pressed again before the browser has stepped back", async () => {
    expect(await pressKeySlowly(3)).toBe("/first searchbox");
    expect(await back()).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("asks for one step back alone, however often its key closes it before the browser is done", async () => {
    expect(await pressKeySlowly(4)).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("stays closed on Forward, which leads on to what is behind it", async () => {
    await open();
    await goToHeading("typed");
    expect(await back()).toBe("/first");
    expect(await step(1)).toBe("/first#typed");
  });

  it("stays closed on Forward when nothing is behind it, and Back then opens the page before", async () => {
    await open();
    await back();
    expect(await step(1)).toBe("/first");
    expect(await back()).toBe("/before");
  });

  it("leaves a longer step to the router", async () => {
    await open();
    expect(await step(-2)).toBe("/before");
  });

  it("leaves a step to an earlier visit of the page to the router", async () => {
    await goTo("/second");
    await goTo("/first");
    await open();
    loads.mockClear();

    expect(await step(-3)).toBe("/first");
    expect(loads).toHaveBeenCalledWith("/first");
  });

  it("leaves a step to another heading to the router", async () => {
    await goToHeading("one");
    await goToHeading("two");
    await open();

    expect(await step(-2)).toBe("/first#one");
    expect(router.state.location.hash).toBe("one");
  });

  it("takes an earlier visit of a heading for no part that has closed", async () => {
    await goToHeading("one");
    await goToHeading("two");
    await goToHeading("one");

    expect(await step(-2)).toBe("/first#one");
  });

  it("is closed on a page that is loaded again, and leaves no step", async () => {
    await open();

    // The browser keeps the entry with its state, and nothing else.
    const { state } = globalThis.history;

    await back();
    leave();
    globalThis.history.pushState(state, "");
    load();

    expect(await visitor(() => undefined)).toBe("/first");
    expect(globalThis.history.state).toEqual(ofPage);
    expect(await back()).toBe("/before");
  });

  it("is closed once no part is left, and the history is the browser's own again", async () => {
    const onPopState = vi.fn<() => void>();

    await open();
    cleanup();
    globalThis.addEventListener("popstate", onPopState, { once: true });
    await back();
    expect(onPopState).toHaveBeenCalledOnce();

    // A slow machine takes longer for the step than for a timer.
    const stepped = new Promise((resolve) => {
      globalThis.addEventListener("popstate", resolve, { once: true });
    });

    globalThis.history.forward();
    await stepped;

    const { length } = globalThis.history;

    globalThis.history.pushState(null, "", "/second");
    expect(globalThis.history).toHaveLength(length + 1);

    load();
    expect(await visitor(() => undefined)).toBe("/second");
  });
});

describe("what is open over a page, with a mouse", () => {
  beforeEach(async () => {
    await visit("mouse");
  });

  it("adds nothing to the history, and closes when Back opens the page before", async () => {
    const { length } = globalThis.history;

    expect(await open()).toBe("/first navigation");
    expect(globalThis.history).toHaveLength(length);
    expect(await back()).toBe("/before");
  });

  it("closes when a page opens", async () => {
    await open();

    expect(await press("link", "Second")).toBe("/second");
    expect(await back()).toBe("/first");
  });

  it("leaves its links to the browser, and opens an address as a step of its own", async () => {
    await open();
    expect(await isLeftToBrowser("Heading")).toBe(true);

    expect(
      await visitor(() => {
        openAddress("#another");
      }),
    ).toBe("/first#another");
    expect(await back()).toBe("/first#đề-mục");
  });
});
