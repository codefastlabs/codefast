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

import { NavigationStatus } from "#frame/navigation-status";
import { MessagesContext } from "#messages/context";
import { en } from "#messages/en";
import type { Messages } from "#messages/table";
import { vi as vietnamese } from "#messages/vi";

let isOffline = false;

function later(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** A site with its home open: two of its pages are slow, one may fail, and one stays empty. */
async function openSite(messages: Messages = en) {
  const root = createRootRoute({
    component: () => (
      <MessagesContext value={messages}>
        {["/", "/guide", "/slow", "/slow-too", "/fails", "/empty"].map((to) => (
          <Link key={to} to={to}>
            {to}
          </Link>
        ))}
        <Link hash="part" to="/">
          A heading
        </Link>
        <Outlet />
        <NavigationStatus />
      </MessagesContext>
    ),
  });
  const page = (path: string, title: string | undefined, loader = (): Promise<void> => Promise.resolve()) =>
    createRoute({
      component: () => (title === undefined ? <main /> : <h1 lang="en">{title}</h1>),
      errorComponent: () => <h1>This page did not open</h1>,
      getParentRoute: () => root,
      loader,
      path,
    });
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: root.addChildren([
      page("/", "Home"),
      page("/guide", "The guide"),
      page("/slow", "The slow page", () => later(1000)),
      page("/slow-too", "The other slow page", () => later(1000)),
      page("/fails", "The page at last", () => (isOffline ? Promise.reject(new Error("Offline")) : Promise.resolve())),
      page("/empty", undefined),
    ]),
  });

  await router.load();
  render(<RouterProvider router={router} />);
  await pass(1000);

  return router;
}

/** Lets time pass, and whatever waits for it happen. */
async function pass(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

function press(link: string): void {
  fireEvent.click(screen.getByRole("link", { name: link }));
}

/** The title of the page that is open, what is said of it, and whether the line shows that a page loads. */
function now(): { readonly line: boolean; readonly said: string; readonly title: string | undefined } {
  return {
    line: document.querySelector("[data-slot=page-loading]") !== null,
    said: screen.getByRole("status").textContent,
    title: document.querySelector("h1")?.textContent,
  };
}

beforeEach(() => {
  isOffline = false;
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NavigationStatus", () => {
  it("says the title of a page that has opened once the focus is back, and takes it away again", async () => {
    await openSite();
    press("/guide");
    await pass(300);
    expect(now()).toEqual({ line: false, said: "", title: "The guide" });
    await pass(200);
    expect(now()).toEqual({ line: false, said: "The guide", title: "The guide" });
    await pass(6000);
    expect(now().said).toBe("");
  });

  it("shows and says that a page loads once the reader has waited longer than a moment, since the first press", async () => {
    await openSite();
    press("/slow");
    await pass(200);
    expect(now()).toEqual({ line: false, said: "", title: "Home" });
    press("/slow-too");
    await pass(200);
    expect(now()).toEqual({ line: true, said: "Loading", title: "Home" });
    await pass(900);
    expect(now()).toEqual({ line: false, said: "", title: "The other slow page" });
    await pass(400);
    expect(now().said).toBe("The other slow page");
  });

  it("says where the reader is once they go back from a page that loads", async () => {
    const router = await openSite();

    press("/slow");
    await pass(400);
    act(() => {
      router.history.back();
    });
    await pass(500);
    expect(now()).toEqual({ line: false, said: "Home", title: "Home" });
  });

  it("says nothing of the page that came with the document, nor of a heading on it", async () => {
    await openSite();
    expect(now()).toEqual({ line: false, said: "", title: "Home" });
    press("A heading");
    await pass(500);
    expect(now().said).toBe("");
  });

  it("says the title of a page that opens at last where it failed to before", async () => {
    // React and the router both report the error.
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await openSite();
    isOffline = true;
    press("/fails");
    await pass(500);
    expect(now().said).toBe("This page did not open");
    isOffline = false;
    press("/fails");
    await pass(500);
    expect(now()).toEqual({ line: false, said: "The page at last", title: "The page at last" });
  });

  it("shows that a page loads for as long as nothing is on it, since its document is on the way", async () => {
    await openSite();
    press("/empty");
    await pass(3000);
    expect(now()).toEqual({ line: true, said: "Loading", title: undefined });
  });

  it("says that a page loads in the language of the reader, and the title in that of the page", async () => {
    await openSite(vietnamese);
    press("/slow");
    await pass(400);
    expect(now().said).toBe("Đang tải");
    await pass(1200);
    expect(screen.getByRole("status").querySelector("[lang=en]")?.textContent).toBe("The slow page");
  });
});
