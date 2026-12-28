import type { TocEntry } from "@internal/docs-content/manifest";
import type { AnyRouter } from "@tanstack/react-router";
import { createMemoryHistory, createRootRoute, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

import { TableOfContentsRail } from "#frame/table-of-contents";
import { createMemoryConsentStorage, createTestRuntime, TestSite } from "#tests/unit/support/site";

/** The headings of a page, and how far down a link to each leads. The page ends before the last three come up there. */
const PLACES = new Map([
  ["bind", 300],
  ["resolve", 900],
  ["scope", 1300],
  ["dispose", 1500],
  ["test", 1700],
]);
const END = 1200;
const WINDOW = 800;

/** The room a link leaves over a heading, for the header. */
const ROOM = 100;

const TOC: ReadonlyArray<TocEntry> = [...PLACES.keys()].map((id) => ({ depth: 2, id, title: id }));

let router: AnyRouter;

function placeOf(id: string): number {
  return PLACES.get(id) ?? Number.NaN;
}

/** The id of the heading that the outline marks. */
function marked(): string {
  return screen.getByRole("link", { current: "location" }).textContent;
}

/** Scrolls the page, as the reader or the browser does. */
function scrollPage(position: number): string {
  vi.stubGlobal("scrollY", position);
  fireEvent.scroll(globalThis.window);

  return marked();
}

/** Has the browser and the router open a heading of the page. */
async function goTo(id: string): Promise<string> {
  await act(() => router.navigate({ hash: id, to: "/" }));

  return scrollPage(Math.min(placeOf(id), END));
}

function press(id: string): Promise<string> {
  fireEvent.click(screen.getByRole("link", { name: id }));

  return goTo(id);
}

/** Opens the page at an address, with the page scrolled to where the browser has put it. */
function open({ end = END, hash = "", scrolled = 0 } = {}): void {
  vi.stubGlobal("innerHeight", WINDOW);
  vi.stubGlobal("scrollY", scrolled);
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(WINDOW + end);
  vi.spyOn(HTMLHeadingElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLHeadingElement,
  ) {
    return new DOMRect(0, placeOf(this.id) + ROOM - globalThis.scrollY);
  });
  router = createRouter({
    history: createMemoryHistory({ initialEntries: [`/${hash}`] }),
    routeTree: createRootRoute(),
  });
  render(
    <RouterContextProvider router={router}>
      <TestSite consent={createTestRuntime(createMemoryConsentStorage())}>
        {TOC.map(({ id }) => (
          <h2 key={id} id={id} style={{ scrollMarginTop: ROOM }}>
            {id}
          </h2>
        ))}
        <TableOfContentsRail editUrl="https://example.com" toc={TOC} />
      </TestSite>
    </RouterContextProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useCurrentHeading", () => {
  it("marks each heading in turn on the way down, and the last one at the end of the page", () => {
    open();

    const seen = Array.from({ length: END / 50 + 1 }, (_, step) => scrollPage(step * 50));

    expect(seen.filter((id, step) => id !== seen[step - 1])).toEqual([...PLACES.keys()]);
    expect(scrollPage(placeOf("resolve") - 200)).toBe("bind");
  });

  it("marks a heading from where its own link leads, on a page that is long enough", () => {
    open({ end: 5000 });

    expect(scrollPage(placeOf("resolve") - 2)).toBe("bind");
    expect(scrollPage(placeOf("resolve"))).toBe("resolve");
  });

  it("marks the last heading on a page that stops a little before its height says, as a zoomed one does", () => {
    open();

    expect(scrollPage(END - 0.6)).toBe("test");
  });

  it.each([...PLACES.keys()])("marks the heading that a press led to: %s", async (id) => {
    open();

    expect(await press(id)).toBe(id);
  });

  it("marks a pressed heading that the end of the page keeps down only until the reader scrolls on", async () => {
    open();
    await press("scope");

    expect(scrollPage(placeOf("bind"))).toBe("bind");
    expect(scrollPage(END)).toBe("test");
  });

  it("marks a heading that is pressed again, though the address stays the same", async () => {
    open();
    await press("scope");
    scrollPage(0);

    expect(await press("scope")).toBe("scope");
  });

  it("marks the next heading that is pressed at the end of the page, where nothing scrolls", async () => {
    open();
    await press("scope");
    fireEvent.click(screen.getByRole("link", { name: "dispose" }));
    await act(() => router.navigate({ hash: "dispose", to: "/" }));

    expect(marked()).toBe("dispose");
  });

  it("marks the heading that the address names", () => {
    open({ hash: "#dispose", scrolled: END });

    expect(marked()).toBe("dispose");
  });

  it("marks the heading of the address once the router has scrolled there", () => {
    open({ hash: "#dispose" });

    expect(marked()).toBe("bind");
    expect(scrollPage(END)).toBe("dispose");
  });

  it("marks where the reader is on a page that is loaded again further down", () => {
    open({ hash: "#bind", scrolled: placeOf("resolve") });

    expect(marked()).toBe("resolve");
  });

  it("marks the first heading of a page that does not scroll, until another one is pressed", async () => {
    open({ end: 0 });

    expect(marked()).toBe("bind");
    await act(() => router.navigate({ hash: "scope", to: "/" }));
    expect(marked()).toBe("scope");
  });
});
