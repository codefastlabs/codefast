import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { useState } from "react";

import { useCurrentInView } from "#frame/use-current-in-view";

const ROW = 20;
const BOX = 100;
const PAGES = Array.from({ length: 30 }, (_, index) => `/page-${String(index)}`);

function Navigation(): JSX.Element {
  const currentInView = useCurrentInView();

  return (
    <>
      <nav aria-label="Pages" ref={currentInView}>
        {PAGES.map((url) => (
          <Link key={url} to={url}>
            {url}
          </Link>
        ))}
      </nav>
      <Outlet />
    </>
  );
}

/** The navigation of a menu, or of a sidebar that hydrates late: it mounts once the page has rendered. */
function LateNavigation(): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);

  return isOpen ? (
    <Navigation />
  ) : (
    <button
      type="button"
      onClick={() => {
        setIsOpen(true);
      }}
    >
      Open
    </button>
  );
}

async function renderAt(url: string) {
  const { router } = await renderRouter(url, Navigation);

  return { box: await screen.findByRole("navigation"), router };
}

async function renderRouter(url: string, component: () => JSX.Element) {
  const root = createRootRoute({ component });
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [url] }),
    routeTree: root.addChildren([createRoute({ getParentRoute: () => root, path: "$page" })]),
    scrollRestoration: true,
  });

  render(<RouterProvider router={router} />);
  await vi.waitFor(() => {
    expect(router.state.resolvedLocation?.pathname).toBe(url);
  });

  return { router };
}

// jsdom lays nothing out: the box is as tall as `boxHeight` at the top of the window, 0 while it is hidden, and each link
// is a row of 20px inside it.
let boxHeight = BOX;
const observers = new Set<() => void>();

/** Changes the box's height as a turned screen would, and tells whoever observes it. */
function resize(height: number): void {
  boxHeight = height;

  for (const notify of observers) {
    notify();
  }
}

beforeEach(() => {
  boxHeight = BOX;
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => boxHeight);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const { parentElement } = this;

    if (boxHeight === 0) {
      return new DOMRect();
    }

    return this.tagName === "A" && parentElement !== null
      ? new DOMRect(0, [...parentElement.children].indexOf(this) * ROW - parentElement.scrollTop, 200, ROW)
      : new DOMRect(0, 0, 200, boxHeight);
  });
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly #notify: () => void;

      constructor(notify: () => void) {
        this.#notify = notify;
      }

      disconnect(): void {
        observers.delete(this.#notify);
      }

      observe(): void {
        observers.add(this.#notify);
        this.#notify();
      }

      unobserve(): void {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useCurrentInView", () => {
  it("brings an entry out of sight to the middle of the box", async () => {
    const { box } = await renderAt("/page-20");

    expect(box.scrollTop).toBe(20 * ROW - (BOX - ROW) / 2);
  });

  it("leaves a box that already shows the entry where it is", async () => {
    const { box, router } = await renderAt("/page-20");
    const { scrollTop } = box;

    await act(() => router.navigate({ to: "/page-21" }));

    expect(box.scrollTop).toBe(scrollTop);
  });

  it("follows the page after a navigation", async () => {
    const { box, router } = await renderAt("/page-20");

    await act(() => router.navigate({ to: "/page-0" }));

    expect(box.scrollTop).toBeLessThanOrEqual(0);
  });

  it("leaves the box where it is on a page the navigation does not list", async () => {
    const { box, router } = await renderAt("/page-20");
    const { scrollTop } = box;

    await act(() => router.navigate({ to: "/unlisted" }));

    expect(box.scrollTop).toBe(scrollTop);
  });

  it("shows the entry again after going back to a page where the reader had scrolled it away", async () => {
    const { box, router } = await renderAt("/page-20");

    box.scrollTop = 0;
    fireEvent.scroll(box);
    await act(() => router.navigate({ to: "/page-1" }));
    await act(async () => {
      router.history.back();
      await vi.waitFor(() => {
        expect(router.state.resolvedLocation?.pathname).toBe("/page-20");
      });
    });

    expect(box.scrollTop).toBe(20 * ROW - (BOX - ROW) / 2);
  });

  it("leaves the box as the reader has it on a link to a heading of the page", async () => {
    const { box, router } = await renderAt("/page-20");

    box.scrollTop = 0;
    await act(() => router.navigate({ hash: "usage", to: "/page-20" }));

    expect(box.scrollTop).toBe(0);

    // The same link again changes neither the path nor the hash.
    await act(() => router.navigate({ hash: "usage", to: "/page-20" }));

    expect(box.scrollTop).toBe(0);
  });

  it("leaves a box that mounted after the page rendered as the reader has it on a link to a heading", async () => {
    const { router } = await renderRouter("/page-20", LateNavigation);

    fireEvent.click(await screen.findByRole("button", { name: "Open" }));

    const box = screen.getByRole("navigation");

    expect(box.scrollTop).toBe(20 * ROW - (BOX - ROW) / 2);

    box.scrollTop = 0;
    await act(() => router.navigate({ hash: "usage", to: "/page-20" }));

    expect(box.scrollTop).toBe(0);
  });

  it("brings the entry into view when a hidden box first shows", async () => {
    boxHeight = 0;

    const { box } = await renderAt("/page-20");

    expect(box.scrollTop).toBe(0);

    resize(BOX);

    expect(box.scrollTop).toBe(20 * ROW - (BOX - ROW) / 2);
  });

  it("leaves the box as the reader has it when it only changes size", async () => {
    const { box } = await renderAt("/page-20");

    box.scrollTop = 0;
    resize(BOX / 2);

    expect(box.scrollTop).toBe(0);
  });

  it("stops watching a box that is gone", async () => {
    await renderAt("/page-20");
    cleanup();

    expect(observers.size).toBe(0);
  });
});
