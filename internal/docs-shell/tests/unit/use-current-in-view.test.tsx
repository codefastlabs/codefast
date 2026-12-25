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

import { useCurrentInView } from "#use-current-in-view";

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

async function renderAt(url: string) {
  const root = createRootRoute({ component: Navigation });
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [url] }),
    routeTree: root.addChildren([createRoute({ getParentRoute: () => root, path: "$page" })]),
    scrollRestoration: true,
  });

  render(<RouterProvider router={router} />);

  return { box: await screen.findByRole("navigation"), router };
}

// jsdom lays nothing out: the box is 100px tall at the top of the window, and each link a row of 20px inside it.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const { parentElement } = this;

    return this.tagName === "A" && parentElement !== null
      ? new DOMRect(0, [...parentElement.children].indexOf(this) * ROW - parentElement.scrollTop, 200, ROW)
      : new DOMRect(0, 0, 200, BOX);
  });
  vi.stubGlobal("scrollTo", vi.fn());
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
  });
});
